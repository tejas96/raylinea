import { ConflictException, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { PaperFile, RoofPaper, RoofPaperContent, RoofPaperWrite } from '@raylinea/contracts';
import { holdsOutright, PAPER_LANGUAGE } from '@raylinea/domain';
import { createTranslator } from '@raylinea/i18n';
import { PinoLogger } from 'nestjs-pino';
import type { Act } from '../../common/auth/session-context';
import type { LeadReader } from '../crm/crm.public';
import { SettingsService } from '../settings/settings.public';
import { housesSaidOf } from './internal/drawings-paper';
import { SIGN } from './studio.design-read.repository';
import { StudioPaperService, savedSince } from './studio.paper.service';
import { StudioPaperFilesService } from './studio.paper-files.service';
import { type RoofPaperKept, StudioRoofPaperRepository } from './studio.roof-paper.repository';
import { StudioSignedFileService, signRefused } from './studio.signed-file.service';

/**
 * The roof certificate of a building. The device says which design it looked at, and what the engineer wrote: what
 * the roofs are and carry is worked out here, from the design as it is saved. Whoever may sign designs makes one;
 * whoever reaches the design reads it.
 */
@Injectable()
export class StudioRoofPaperService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperService) private readonly papers: StudioPaperService,
    @Inject(StudioRoofPaperRepository) private readonly rows: StudioRoofPaperRepository,
    @Inject(StudioPaperFilesService) private readonly files: StudioPaperFilesService,
    @Inject(StudioSignedFileService) private readonly signed: StudioSignedFileService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  async make(
    reader: LeadReader,
    designId: string,
    asked: RoofPaperWrite,
    madeBy: string,
    act: Act,
  ): Promise<RoofPaper> {
    const { version: saved, site: seenSite, counted: count, roof, mark: seen, ...engineer } = asked;
    const { tenantId } = reader;
    const design = await this.papers.reached(reader, designId);
    if (!holdsOutright(reader.roles, SIGN)) {
      throw new ForbiddenException('Your role does not make roof certificates.');
    }
    await this.papers.holdToSave(reader, designId, saved);
    const { signedFileId } = engineer;
    if (signedFileId !== null) await this.signed.held(tenantId, designId, signedFileId);
    const pack = await this.settings.packOf(tenantId);
    const { formats } = pack;
    const [head, beside] = await Promise.all([
      this.papers.headOf(tenantId, design, { madeBy, now: act.now, formats }),
      this.papers.keptBeside(reader, designId, pack),
    ]);
    const of = await this.rows.versionOf(
      tenantId,
      { designId, saved, seenSite, count, ...beside },
      act,
    );
    if (of === null) throw savedSince();
    const { weather, roofs } = beside;
    const houses = await this.housesOf({
      ...{ document: of.document, design, weather, formats, roofs },
    });
    const at = houses.findIndex(({ roofIds }) => roofIds.includes(roof));
    const house = houses[at];
    if (house === undefined) throw signRefused('nothing');
    const { roofIds, groups, notes, mark } = house;
    if (mark !== seen) throw savedSince();
    const content: RoofPaperContent = {
      kind: 'roof',
      ...head,
      issue: { job: of.job, version: of.number },
      ...{ roof, house: { number: at + 1, of: houses.length } },
      groups: [...groups],
      ...{ notes: [...notes], mark, ...engineer },
    };
    const kept = await this.rows.keep(
      tenantId,
      { designId, saved, versionId: of.id, roofIds, content },
      act,
    );
    if (kept === null) throw new ConflictException('This building has a newer certificate.');
    return this.shown(tenantId, kept);
  }

  /** The newest made for each roof, the newest first: the first with a roof of a building is the one it has. */
  async list(reader: LeadReader, designId: string): Promise<RoofPaper[]> {
    await this.papers.reached(reader, designId);
    const { tenantId } = reader;
    const kept = await this.rows.list(tenantId, designId);
    return Promise.all(kept.map((paper) => this.shown(tenantId, paper)));
  }

  /** What is saved and sent: the certificate that was signed on paper, where there is one; `null` while it is printed. */
  async file(reader: LeadReader, designId: string, paperId: string): Promise<PaperFile | null> {
    const { tenantId } = reader;
    const paper = await this.papers.readable(reader, designId, paperId, 'roof');
    const { signedFileId } = paper.content;
    if (signedFileId === null) return this.files.pdf(tenantId, paper);
    const type = await this.signed.held(tenantId, designId, signedFileId);
    return this.files.link(tenantId, paper, signedFileId, type);
  }

  /** The paper a print grant names, or `null`: no such paper, or a grant that does not hold. */
  async printable(paperId: string, grant: string, now: number): Promise<RoofPaper | null> {
    const found = await this.files.granted('roof', paperId, grant, now);
    return found && this.shown(found.tenantId, found.paper);
  }

  /** The steel of a design may fail on what is odd in it: the person is told that it did, and the log of which and why. */
  private async housesOf(drawn: Parameters<typeof housesSaidOf>[1]) {
    const { t } = await createTranslator(PAPER_LANGUAGE);
    try {
      return housesSaidOf(t, drawn);
    } catch (error) {
      const designId = drawn.design.design.id;
      this.logger.error({ err: error, designId }, 'the roof certificate of a design is not made');
      throw error;
    }
  }

  /** As a screen and the printer draw it, the logo by an address that opens for some minutes. */
  private async shown(tenantId: string, { id, content }: RoofPaperKept): Promise<RoofPaper> {
    const { kind: _kind, replaces: _replaces, ...said } = content;
    return { ...said, id, company: await this.papers.companyShown(tenantId, content.company) };
  }
}
