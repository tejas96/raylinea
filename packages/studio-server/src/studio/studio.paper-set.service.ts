import {
  ConflictException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PAPER_UNREADABLE,
  PAPERS_NOT_ONE_SET,
  type PaperFile,
  type PaperSetContent,
  type PaperSetWrite,
  paperUnreadableEnvelope,
} from '@raylinea/contracts';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { ContractException, refusalWithFacts } from '@raylinea/server/errors/contract-exception';
import { SettingsService } from '../settings/settings.public';
import { setFaultOf } from './internal/paper-set';
import { holdToRates } from './studio.bom-paper.service';
import { StudioPaperRepository } from './studio.paper.repository';
import { StudioPaperService } from './studio.paper.service';
import { StudioPaperFilesService } from './studio.paper-files.service';
import { unreadablePaperOf } from './studio.set-file.service';

/** A certificate that was added as a locked or a damaged file: a person can add it again, or leave it out. */
function refusedOver(error: unknown): unknown {
  const paper = unreadablePaperOf(error);
  if (paper === null) return error;
  return refusalWithFacts(paperUnreadableEnvelope, HttpStatus.UNPROCESSABLE_ENTITY, {
    ...{ code: PAPER_UNREADABLE, message: 'The file of one of these papers cannot be read.' },
    facts: { paper },
  });
}

/** The papers of a design that go to one reader together. Each was made by its own route; a set only names them. */
@Injectable()
export class StudioPaperSetService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperService) private readonly papers: StudioPaperService,
    @Inject(StudioPaperRepository) private readonly rows: StudioPaperRepository,
    @Inject(StudioPaperFilesService) private readonly files: StudioPaperFilesService,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  /** The same papers for the same reader, named again by the same person on the same day, are the same set. */
  async make(
    reader: Reader,
    designId: string,
    { reader: forWhom, papers: ids }: PaperSetWrite,
    madeBy: string,
    act: Act,
  ): Promise<{ readonly id: string }> {
    const { tenantId } = reader;
    const design = await this.papers.reached(reader, designId);
    const papers = await this.rows.ofDesign(tenantId, designId, ids);
    const [first] = papers;
    if (first === undefined || papers.length < ids.length) {
      throw new NotFoundException('No such paper.');
    }
    const withRates = papers.some((paper) => paper.withRates);
    holdToRates(reader, withRates);
    const fault = setFaultOf(papers, forWhom);
    if (fault === 'not_theirs') {
      throw new ContractException(
        PAPERS_NOT_ONE_SET,
        'One of these papers is not for this reader.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    // The certificates alone are each of its own version: the set is then of the first one's.
    const of = papers.find(({ kind }) => kind !== 'roof') ?? first;
    const { issue } = of.content;
    if (fault === 'not_one' || issue === undefined || of.versionId === null) {
      throw new ConflictException('The design was saved between two of these papers.');
    }
    const { formats } = await this.settings.packOf(tenantId);
    const head = await this.papers.headOf(tenantId, design, { madeBy, now: act.now, formats });
    const content: PaperSetContent = {
      kind: 'set',
      ...head,
      ...{ issue, reader: forWhom, papers: ids },
    };
    return this.rows.keep(
      tenantId,
      { designId, saved: of.saved, versionId: of.versionId, withRates, content },
      act,
    );
  }

  /** `null` while one of its papers is printed, or while they are joined. */
  async pdf(reader: Reader, designId: string, paperId: string): Promise<PaperFile | null> {
    const { tenantId } = reader;
    const set = await this.papers.readable(reader, designId, paperId, 'set');
    holdToRates(reader, set.withRates);
    const papers = await this.rows.ofDesign(tenantId, designId, set.content.papers);
    const printed = await Promise.all(papers.map((paper) => this.files.made(tenantId, paper)));
    if (printed.includes(null)) return null;
    return this.files.pdf(tenantId, set).catch((error: unknown) => {
      throw refusedOver(error);
    });
  }
}
