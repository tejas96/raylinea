import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { FileDownload, ProposalVersion, ProposalVersionSummary } from '@raylinea/contracts';
import {
  type PrintedDocument,
  type ProposalDocumentStepInput,
  type ProposalDocumentStepResult,
  proposalDocumentWorkflow,
  type RecordToPrint,
} from '@raylinea/contracts/workflows';
import { can, type ProposalVersionSnapshot } from '@raylinea/domain';
import { proposalNumberOf, versionDiff } from '@raylinea/domain/server';
import { proposalDocumentFailedNotice } from '@raylinea/i18n';
import { PinoLogger } from 'nestjs-pino';
import { fileNames } from '../../common/file-names';
import { stepCannotSucceed } from '../../common/temporal/temporal.activity-host';
import { TemporalGateway } from '../../common/temporal/temporal.gateway';
import type { LeadReader } from '../crm/crm.public';
import { FileDocumentService } from '../file/file.public';
import { renderedInEveryLanguage } from '../notification/notification.public';
import { SettingsService } from '../settings/settings.public';
import { diffWire, documentWire } from './internal/document-wire';
import { ProposalsAssembler } from './proposals.assembler.service';
import type { ServedVersion } from './proposals.link.repository';
import { ProposalLinksRegistry } from './proposals.links.repository';
import { ProposalsPicturesService } from './proposals.pictures.service';
import { ProposalsReadRepository, type VersionFacts } from './proposals.read.repository';
import { ProposalsVersionsRepository } from './proposals.versions.repository';

const PDF = 'application/pdf';

/** The record a version's PDF belongs to, and the copy whose code opens this token's link. */
const pdfOfVersion = ({ tenantId, versionId, tokenId }: ProposalDocumentStepInput) =>
  ({
    tenantId,
    subjectKind: 'proposal_version',
    subjectRef: versionId,
    copy: tokenId ?? null,
  }) as const;

/** Only the paper of a house that its customer may turn has a code. */
const codeOn = (snapshot: ProposalVersionSnapshot, tokenId: string | null): string | null =>
  snapshot.design?.house3d?.shown ? tokenId : null;

/**
 * A proposal's versions: each frozen whole at Generate and read back exactly
 * so — its document from its own snapshot, never assembled again — with what moved since the one
 * before; and its PDF, printed from the web's own print page and then kept, once for each link that
 * the code on it opens.
 */
@Injectable()
export class ProposalsVersionsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ProposalsReadRepository) private readonly reads: ProposalsReadRepository,
    @Inject(ProposalsVersionsRepository) private readonly versionRows: ProposalsVersionsRepository,
    @Inject(ProposalsAssembler) private readonly assembler: ProposalsAssembler,
    @Inject(ProposalsPicturesService) private readonly pictures: ProposalsPicturesService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
    @Inject(TemporalGateway) private readonly temporal: TemporalGateway,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
    @Inject(ProposalLinksRegistry) private readonly links: ProposalLinksRegistry,
  ) {}

  async versions(reader: LeadReader, proposalId: string): Promise<ProposalVersionSummary[]> {
    const pack = await this.settings.packOf(reader.tenantId);
    const facts = await this.reads.facts(reader, proposalId, pack.formats);
    if (facts === null) throw new NotFoundException('No such proposal.');
    return (await this.assembler.detail(reader, facts)).versions;
  }

  async version(reader: LeadReader, proposalId: string, version: number): Promise<ProposalVersion> {
    const pack = await this.settings.packOf(reader.tenantId);
    const facts = await this.facts(reader, proposalId, version);
    const { frozen, before, proposal } = facts;
    const summary = (await this.assembler.detail(reader, facts)).versions.find(
      (one) => one.version === version,
    );
    if (summary === undefined) throw new NotFoundException('No such version.');
    // A version never hands out our cost or a margin, whoever reads it.
    const wire = { minorUnitDigits: pack.formats.minorUnitDigits, seesCost: false };
    return {
      ...summary,
      proposalId,
      document: documentWire(
        frozen.snapshot,
        {
          number: proposal.number === null ? null : proposalNumberOf(proposal.number),
          version,
          date: new Date(summary.generatedAt),
          ...(await this.pictures.ofDocument(reader.tenantId, frozen.snapshot)),
          customerLink: this.links.addressOfToken(
            codeOn(frozen.snapshot, await this.tokenFor(reader, proposal.leadId)),
          ),
          preparedByUserId: summary.generatedBy?.userId ?? null,
        },
        wire,
      ),
      diff:
        before === null
          ? null
          : diffWire(versionDiff(before.snapshot, frozen.snapshot), wire.minorUnitDigits),
    };
  }

  /**
   * A version's PDF link, for a reader who may see its lead: the kept one, or one made now. A render
   * still going after the wait a person is given (`resultWhileAPersonWaits`) — or a renderer that
   * cannot be reached — answers null, and the next ask for the same copy joins the same run.
   */
  async pdf(
    reader: LeadReader,
    proposalId: string,
    version: number,
  ): Promise<{ download: FileDownload | null }> {
    const { frozen, proposal } = await this.facts(reader, proposalId, version);
    const { id: versionId, snapshot } = frozen;
    const tokenId = await this.tokenFor(reader, proposal.leadId);
    return { download: await this.pdfOf(reader.tenantId, { versionId, snapshot }, tokenId) };
  }

  /**
   * The kept PDF of a version, or one made now — for the customer's link too. `tokenId` is of the link
   * that its code opens: a PDF read on a link opens that link, so one turned off leaves no other way in.
   */
  async pdfOf(
    tenantId: string,
    { versionId, snapshot }: Pick<ServedVersion, 'versionId' | 'snapshot'>,
    tokenId: string | null,
  ): Promise<FileDownload | null> {
    const code = codeOn(snapshot, tokenId);
    const kept =
      (await this.documents.kept(tenantId, 'proposal_version', versionId, code)) ??
      (await this.made({ tenantId, versionId, ...(code !== null && { tokenId: code }) }));
    if (kept === null) return null;
    const served = await this.versionRows.byId(tenantId, versionId);
    const name = served && (await fileNames()).proposal(served);
    return this.documents.signedDownload(tenantId, kept, name, Date.now());
  }

  /**
   * The page to print — the web's own print page, behind a short-lived grant — and the store's
   * signed address its PDF is PUT to; nothing when the PDF is kept.
   */
  async page(copy: ProposalDocumentStepInput): Promise<RecordToPrint> {
    const { tenantId, versionId, tokenId } = copy;
    const kept = await this.documents.kept(tenantId, 'proposal_version', versionId, tokenId);
    if (kept !== null) return { kind: 'kept', fileId: kept };
    if (!(await this.versionRows.exists(tenantId, versionId))) return null;
    const page = await this.documents.pageToPrint(
      'proposal',
      pdfOfVersion(copy),
      'application/pdf',
    );
    return { kind: 'page', ...page };
  }

  /**
   * Keeps the PDF the renderer PUT against the version, once; a version gone since ends the step.
   * A store without what was printed fails the step for good: only a new print can cure it.
   */
  async keep(
    { tenantId, versionId, tokenId, ...printed }: ProposalDocumentStepInput & PrintedDocument,
    now: number,
  ): Promise<ProposalDocumentStepResult> {
    if (!(await this.versionRows.exists(tenantId, versionId))) return { fileId: null };
    const fileId = await this.documents.keepPut({
      ...pdfOfVersion({ tenantId, versionId, tokenId }),
      ...printed,
      contentType: PDF,
      now,
    });
    if (fileId === null) {
      throw stepCannotSucceed(`version ${versionId}'s PDF is not in the store as it was printed`);
    }
    return { fileId };
  }

  /** Tells the proposal's owner its version's PDF could not be made. */
  async failed({ tenantId, versionId }: ProposalDocumentStepInput, now: number): Promise<void> {
    const served = await this.versionRows.byId(tenantId, versionId);
    if (served === null) return;
    this.logger.warn({ versionId }, 'proposal PDF failed both tries');
    await this.versionRows.tellPdfFailed(tenantId, versionId, {
      wordsIn: await renderedInEveryLanguage((translate) =>
        proposalDocumentFailedNotice(translate, {
          number: served.number,
          version: served.version,
        }),
      ),
      quietHours: await this.settings.quietHoursOf(tenantId),
      at: new Date(now),
    });
  }

  private async facts(
    reader: LeadReader,
    proposalId: string,
    version: number,
  ): Promise<VersionFacts> {
    const pack = await this.settings.packOf(reader.tenantId);
    const facts = await this.reads.version(reader, proposalId, version, pack.formats);
    if (facts === null) throw new NotFoundException('No such version.');
    return facts;
  }

  /**
   * The token of the customer's own link, for a reader's copy on the screen and on paper. The address
   * is the customer's key: a member who may not hand it out gets a copy without it.
   */
  private async tokenFor(reader: LeadReader, leadId: string): Promise<string | null> {
    if (!can(reader.roles, 'customer_link.mint_customer_link')) return null;
    return this.links.tokenOnPaper(reader.tenantId, leadId);
  }

  /** The PDF made by its workflow, waited for a while; null when it is not ready in time. */
  private async made(input: ProposalDocumentStepInput): Promise<string | null> {
    try {
      return (
        (await this.temporal.resultWhileAPersonWaits(proposalDocumentWorkflow, input))?.fileId ??
        null
      );
    } catch (error) {
      // The version stands and its page still reads: an unreachable renderer only delays the PDF.
      this.logger.warn({ err: error, versionId: input.versionId }, 'proposal PDF not made');
      return null;
    }
  }
}
