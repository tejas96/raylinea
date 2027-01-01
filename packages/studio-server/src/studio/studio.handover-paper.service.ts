import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  HandoverPaper,
  HandoverPaperContent,
  HandoverPaperWrite,
  PaperFile,
} from '@raylinea/contracts';
import { type HandoverPaperKind, type HandoverSaid, PAPER_LANGUAGE } from '@raylinea/domain';
import { createTranslator } from '@raylinea/i18n';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { PinoLogger } from 'nestjs-pino';
import { handoverSaidOf, yearToldOf } from './internal/drawings-paper';
import { StudioHandoverPaperRepository } from './studio.handover-paper.repository';
import { type StoredPaper, StudioPaperRepository } from './studio.paper.repository';
import { StudioPaperService, savedSince } from './studio.paper.service';
import { StudioPaperFilesService } from './studio.paper-files.service';

/**
 * The papers that go with a plant once it is built. Each is made from the design as it is saved, at every stage: one
 * that is not as built says so. Whoever reaches the design makes them.
 */
@Injectable()
export class StudioHandoverPaperService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperService) private readonly papers: StudioPaperService,
    @Inject(StudioHandoverPaperRepository)
    private readonly versions: StudioHandoverPaperRepository,
    @Inject(StudioPaperRepository) private readonly rows: StudioPaperRepository,
    @Inject(StudioPaperFilesService) private readonly files: StudioPaperFilesService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /** The same words of one version, made again by the same person on the same day, are the same paper. */
  async make(
    reader: Reader,
    designId: string,
    asked: HandoverPaperWrite,
    madeBy: string,
    act: Act,
  ): Promise<HandoverPaper> {
    const { version: saved, what } = asked;
    const { tenantId } = reader;
    const { head, ask, drawn } = await this.papers.startOf(reader, designId, asked, madeBy, act);
    const version = await this.versions.versionOf(tenantId, ask, act);
    if (version === null) throw savedSince();
    const { id: versionId, document, job, stage } = version;
    // A version that differs in its BOM alone has the drawings that the crew builds from.
    const number = version.crewVersion ?? version.number;
    const said = await this.said(what, designId, {
      ...{ ...drawn, document, yearKwh: yearToldOf(asked) },
      of: { stage, version: number, company: head.company },
    });
    if (said === null) throw new NotFoundException('Nothing is built from this design yet.');
    const content: HandoverPaperContent = {
      ...{ kind: 'handover', what, ...head, issue: { job, version: number } },
      lacks: [...said.lacks],
      tables: said.tables.map(({ rows, heads, ...table }) => ({
        ...{ ...table, heads: [...heads] },
        rows: rows.map((row) => [...row]),
      })),
      notes: [...said.notes],
    };
    const paper = { designId, saved, versionId, withRates: false, content };
    return this.shown(tenantId, await this.rows.keep(tenantId, paper, act));
  }

  /** `null` while it is printed. */
  async pdf(reader: Reader, designId: string, paperId: string): Promise<PaperFile | null> {
    const paper = await this.papers.readable(reader, designId, paperId, 'handover');
    return this.files.pdf(reader.tenantId, paper);
  }

  /** The paper a print grant names, or `null`: no such paper, or a grant that does not hold. */
  async printable(paperId: string, grant: string, now: number): Promise<HandoverPaper | null> {
    const found = await this.files.granted('handover', paperId, grant, now);
    return found && this.shown(found.tenantId, found.paper);
  }

  /** What is odd in a design may fail its sums: the person is told that it did, and the log of which and why. */
  private async said(
    what: HandoverPaperKind,
    designId: string,
    drawn: Parameters<typeof handoverSaidOf>[2],
  ): Promise<HandoverSaid | null> {
    const { t } = await createTranslator(PAPER_LANGUAGE);
    try {
      return handoverSaidOf(t, what, drawn);
    } catch (error) {
      this.logger.error({ err: error, designId, what }, 'a paper after the build is not made');
      throw error;
    }
  }

  /** As a screen and the printer draw it, the logo by an address that opens for some minutes. */
  private async shown(
    tenantId: string,
    { id, content }: Pick<StoredPaper<'handover'>, 'id' | 'content'>,
  ): Promise<HandoverPaper> {
    const { kind: _kind, ...said } = content;
    return { ...said, id, company: await this.papers.companyShown(tenantId, content.company) };
  }
}
