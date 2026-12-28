import { createHash } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { BomPaper, BomPaperWrite } from '@raylinea/contracts';
import { can, localDate } from '@raylinea/domain';
import type { Act } from '../../common/auth/session-context';
import { companyAddress } from '../../common/company-address';
import type { LeadReader } from '../crm/crm.public';
import { FileDocumentService } from '../file/file.public';
import { SettingsService } from '../settings/settings.public';
import { askOfPaper, type PaperFacts, paperContentOf } from './internal/bom-paper';
import { StudioBomCostService } from './studio.bom-cost.service';
import { type StoredPaper, StudioBomPaperRepository } from './studio.bom-paper.repository';
import { StudioDocumentRepository } from './studio.document.repository';
import { type DesignFacts, StudioRepository } from './studio.repository';

const MANAGE_CATALOG = 'onboarding.manage_catalog';

/** The site as a person finds it: its name, then its address, or its area where no one typed an address. */
function siteSaid({ name, address, area }: DesignFacts['site']): string | null {
  const place = address ?? (area && [area.area, area.district].filter(Boolean).join(', '));
  return [name, place].filter(Boolean).join(', ') || null;
}

/**
 * The BOM on paper. The device says the words and the counts as its list shows them; the server says whose
 * paper it is and, for a person with the right to money, what it costs. A paper is kept as it was made.
 */
@Injectable()
export class StudioBomPaperService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioDocumentRepository) private readonly drawings: StudioDocumentRepository,
    @Inject(StudioBomPaperRepository) private readonly papers: StudioBomPaperRepository,
    @Inject(StudioBomCostService) private readonly costs: StudioBomCostService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
  ) {}

  /** The same list, made again by the same person on the same day, is the same paper. */
  async make(
    reader: LeadReader,
    designId: string,
    write: BomPaperWrite,
    madeBy: string,
    act: Act,
  ): Promise<BomPaper> {
    const { tenantId } = reader;
    const { withRates, version } = write;
    const design = await this.reached(reader, designId);
    holdToRates(reader, withRates);
    const drawing = await this.drawings.documentOf(reader, designId);
    if ((drawing?.version ?? 0) !== version) {
      throw new ConflictException('The design was saved after this list was counted.');
    }
    // Without rates no price, tax or supplier is even read.
    const money = withRates
      ? await this.costs.cost(reader, designId, askOfPaper(write), act.now)
      : null;
    const facts = await this.factsOf(tenantId, design, madeBy, act.now);
    const content = paperContentOf(write, facts, money);
    const contentHash = createHash('sha256').update(JSON.stringify(content)).digest('hex');
    const made = { designId, version, content, contentHash };
    const id = await this.papers.keep(tenantId, made, act);
    return this.drawn(tenantId, { id, content });
  }

  /** A paper for one of its files: the reader reaches its design and, where it holds money, may see that. */
  async readable(reader: LeadReader, designId: string, paperId: string): Promise<StoredPaper> {
    await this.reached(reader, designId);
    const paper = await this.papers.find(reader.tenantId, paperId);
    if (paper === null || paper.designId !== designId)
      throw new NotFoundException('No such paper.');
    holdToRates(reader, paper.withRates);
    return paper;
  }

  /** The paper as a screen and the printer draw it, its logo by an address that opens for some minutes. */
  async drawn(
    tenantId: string,
    { id, content }: Pick<StoredPaper, 'id' | 'content'>,
  ): Promise<BomPaper> {
    const { logoFileId, ...company } = content.company;
    const logo =
      logoFileId === null
        ? null
        : await this.documents.signedDownload(tenantId, logoFileId, null, Date.now());
    return { ...content, id, company: { ...company, logoUrl: logo?.url ?? null } };
  }

  private async reached(reader: LeadReader, designId: string): Promise<DesignFacts> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    return facts;
  }

  private async factsOf(
    tenantId: string,
    { design, customerName, site }: DesignFacts,
    madeBy: string,
    now: number,
  ): Promise<PaperFacts> {
    const [profile, pack] = await Promise.all([
      this.settings.businessProfile(tenantId),
      this.settings.packOf(tenantId),
    ]);
    return {
      day: localDate(now, pack.formats.timeZone),
      madeBy,
      company: {
        name: profile.companyName ?? '',
        address: companyAddress(profile, ', ') || null,
        logoFileId: profile.logoFileId,
      },
      project: customerName,
      site: siteSaid(site),
      design: design.ordinal,
    };
  }
}

function holdToRates({ roles }: LeadReader, withRates: boolean): void {
  if (withRates && !can(roles, MANAGE_CATALOG)) {
    throw new ForbiddenException('Your role does not see what things cost.');
  }
}
