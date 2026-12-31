import { Inject, Injectable } from '@nestjs/common';
import type {
  BasisPaper,
  BasisPaperContent,
  BasisPaperWrite,
  PaperFile,
} from '@raylinea/contracts';
import { PAPER_LANGUAGE } from '@raylinea/domain';
import { createTranslator } from '@raylinea/i18n';
import { PinoLogger } from 'nestjs-pino';
import type { Act } from '../../common/auth/session-context';
import type { LeadReader } from '../crm/crm.public';
import { SettingsService } from '../settings/settings.public';
import { basisSaidOf } from './internal/drawings-paper';
import { type BasisPaperKept, StudioBasisPaperRepository } from './studio.basis-paper.repository';
import { StudioPaperService, savedSince } from './studio.paper.service';
import { StudioPaperFilesService } from './studio.paper-files.service';

/**
 * The design basis report. The device says which design it looked at and what that counts: every other value is worked
 * out here, from the design as it is saved, with the sums of its drawings. Whoever reaches the design makes one.
 */
@Injectable()
export class StudioBasisPaperService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperService) private readonly papers: StudioPaperService,
    @Inject(StudioBasisPaperRepository) private readonly rows: StudioBasisPaperRepository,
    @Inject(StudioPaperFilesService) private readonly files: StudioPaperFilesService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /** The same values, made again by the same person on the same day, are the same paper. */
  async make(
    reader: LeadReader,
    designId: string,
    asked: BasisPaperWrite,
    madeBy: string,
    act: Act,
  ): Promise<BasisPaper> {
    const { version: saved, site: seenSite, counted: count, yearUnknown, wiringFaults } = asked;
    const { tenantId } = reader;
    const design = await this.papers.reached(reader, designId);
    await this.papers.holdToSave(reader, designId, saved);
    const pack = await this.settings.packOf(tenantId);
    const { formats } = pack;
    const [head, beside] = await Promise.all([
      this.papers.headOf(tenantId, design, { madeBy, now: act.now, formats }),
      this.papers.keptBeside(reader, designId, pack),
    ]);
    const ask = { designId, saved, seenSite, count, ...beside };
    const of = await this.rows.versionOf(tenantId, ask, act);
    if (of === null) throw savedSince();
    const { document, signs } = of;
    const { weather, roofs } = beside;
    const { groups, notes } = await this.said({
      ...{ document, design, weather, formats, roofs, installer: head.company.name },
      year: count.energy ?? (yearUnknown === true ? null : 'unread'),
    });
    const content: BasisPaperContent = {
      kind: 'basis',
      ...head,
      issue: { job: of.job, version: of.number },
      signs,
      // With no wiring there is nothing to count in it.
      wiringFaults: document.wiring === undefined ? 0 : wiringFaults,
      groups: groups.map(({ title, facts }) => ({ title, facts: [...facts] })),
      notes: [...notes],
    };
    const kept = await this.rows.keep(
      tenantId,
      { designId, saved, versionId: of.id, content },
      act,
    );
    return this.shown(tenantId, kept);
  }

  /** `null` while it is printed. */
  async pdf(reader: LeadReader, designId: string, paperId: string): Promise<PaperFile | null> {
    const paper = await this.papers.readable(reader, designId, paperId, 'basis');
    return this.files.pdf(reader.tenantId, paper);
  }

  /** The paper a print grant names, or `null`: no such paper, or a grant that does not hold. */
  async printable(paperId: string, grant: string, now: number): Promise<BasisPaper | null> {
    const found = await this.files.granted('basis', paperId, grant, now);
    return found && this.shown(found.tenantId, found.paper);
  }

  /** What is odd in a design may fail its sums: the person is told that it did, and the log of which and why. */
  private async said(drawn: Parameters<typeof basisSaidOf>[1]) {
    const { t } = await createTranslator(PAPER_LANGUAGE);
    try {
      return basisSaidOf(t, drawn);
    } catch (error) {
      const designId = drawn.design.design.id;
      this.logger.error({ err: error, designId }, 'the design basis report is not made');
      throw error;
    }
  }

  /** As a screen and the printer draw it, the logo by an address that opens for some minutes. */
  private async shown(tenantId: string, { id, content }: BasisPaperKept): Promise<BasisPaper> {
    const { kind: _kind, ...said } = content;
    return { ...said, id, company: await this.papers.companyShown(tenantId, content.company) };
  }
}
