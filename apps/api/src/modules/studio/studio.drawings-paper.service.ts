import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  DRAWINGS_NOT_SIGNED,
  type DrawingsPaper,
  type DrawingsPaperAnswer,
  type DrawingsPaperContent,
  type DrawingsPaperWrite,
  drawingsNotSignedEnvelope,
  type PaperFile,
  type SignedSheets,
} from '@raylinea/contracts';
import {
  type DesignSignKind,
  type DrawingCode,
  type DrawingPage,
  type DrawnSheet,
  drawingsFor,
  hasViewsSheet,
  PAPER_LANGUAGE,
  type StudioDocument,
  signsAwaited,
  VIEWS_SHEET,
} from '@raylinea/domain';
import { drawingsDxf, NOT_PICTURED } from '@raylinea/domain/studio-kernel';
import { createTranslator, drawingsPaperWords } from '@raylinea/i18n';
import { PinoLogger } from 'nestjs-pino';
import type { Act } from '../../common/auth/session-context';
import { refusalWithFacts } from '../../common/errors/contract-exception';
import type { LeadReader } from '../crm/crm.public';
import { FileDocumentService } from '../file/file.public';
import { SettingsService } from '../settings/settings.public';
import { drawingsMadeOf, drawingsShownOf, drawnKwOf } from './internal/drawings-paper';
import { StudioDesignViewsService } from './studio.design-views.service';
import { StudioDrawingsPaperRepository } from './studio.drawings-paper.repository';
import type { StoredPaper } from './studio.paper.repository';
import { StudioPaperService, savedSince } from './studio.paper.service';
import { StudioPaperFilesService } from './studio.paper-files.service';

const DXF = 'image/vnd.dxf';
/** The CAD file of a paper beside its PDF. */
const CAD_COPY = 'dxf';

type Paper = Pick<StoredPaper<'drawings'>, 'id' | 'content'>;

/** These drawings have pictures of the panels that stand. */
const hasViews = ({ panels }: StudioDocument, only: readonly DrawingCode[]): boolean =>
  hasViewsSheet(only) && (panels?.rows.length ?? 0) > 0;

const notSigned = (missing: readonly DesignSignKind[]) =>
  refusalWithFacts(drawingsNotSignedEnvelope, HttpStatus.UNPROCESSABLE_ENTITY, {
    code: DRAWINGS_NOT_SIGNED,
    message: 'The customer gets the drawings after both signs.',
    facts: { missing: [...missing] },
  });

/** What the place makes in a year, as the sheets say it. */
const yearOf = ({ counted, yearUnknown }: DrawingsPaperWrite) =>
  counted.energy?.kwh ?? (yearUnknown === true ? null : ('unread' as const));

/**
 * The drawings of a design on paper. The device says which design it looked at, what that counts, who the paper is for,
 * which drawings a person picked, and the numbers that a power company knows the site by: the sheets are drawn here,
 * from the design as it is saved, and are kept with the version that it is. A sheet that a sign names is the one that
 * was signed.
 */
@Injectable()
export class StudioDrawingsPaperService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioPaperService) private readonly papers: StudioPaperService,
    @Inject(StudioDrawingsPaperRepository) private readonly rows: StudioDrawingsPaperRepository,
    @Inject(StudioPaperFilesService) private readonly files: StudioPaperFilesService,
    @Inject(StudioDesignViewsService) private readonly views: StudioDesignViewsService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /**
   * The same sheets with the same frame, made again by the same person on the same day, are the same paper. A version
   * that lacks a picture that its sheets need asks the reader's device for them first, where it waits for that.
   */
  async make(
    reader: LeadReader,
    designId: string,
    asked: DrawingsPaperWrite,
    madeBy: string,
    act: Act,
  ): Promise<DrawingsPaperAnswer> {
    const { version: saved, site: seenSite, counted: count, wiringFaults } = asked;
    const { reader: forWhom = 'all', pictures, connection = null } = asked;
    const only = asked.drawings ?? drawingsFor(forWhom);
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
    const of = await this.rows.versionToDraw(tenantId, ask, only, act);
    if (of === null) throw savedSince();
    const { document, signs, signed, pictured, stage, built } = of;
    const missing = signsAwaited(forWhom, signs);
    if (missing.length > 0) throw notSigned(missing);
    const wanted = { answer: 'views_wanted', versionId: of.id } as const;
    const { waits, viewsBarred } =
      pictures === 'wait' && hasViews(document, only)
        ? await this.askedForViews(reader, design, act.now)
        : { waits: false, viewsBarred: null };
    // With none of them there is no need to draw the rest first.
    if (waits && pictured.size === 0) return wanted;
    const { t } = await createTranslator(PAPER_LANGUAGE);
    const { weather, roofs } = beside;
    const drawn = {
      ...{ document, design, weather, formats, roofs, installer: head.company.name },
      ...{ yearKwh: yearOf(asked), built },
      // An app that knows no pictures would draw a sheet of empty rooms.
      set: {
        ...{ only, signed, connection },
        pictured: pictures === undefined ? NOT_PICTURED : pictured,
      },
    };
    const pages = await this.told({ designId, saved }, () => drawingsMadeOf(t, drawn));
    // The design has none of the drawings that a person picked: a paper with no sheet is no paper.
    if (pages.length === 0) throw new NotFoundException('No such sheet.');
    const isPictured = pages.some(({ code }) => code === VIEWS_SHEET);
    if (waits && !isPictured) return wanted;
    const kept = await this.rows.keep(
      tenantId,
      {
        ...{ designId, saved, versionId: of.id, pages, forWhom, roofs },
        contentOf: (sheetsId): DrawingsPaperContent => ({
          kind: 'drawings',
          ...head,
          // A version that differs in its BOM alone has the drawings that the crew builds from.
          issue: { job: of.job, version: of.crewVersion ?? of.number },
          ...{ kw: drawnKwOf(document), drawnBy: design.design.createdByName, signs, sheetsId },
          ...{ wiringFaults, reader: forWhom, stage },
        }),
      },
      act,
    );
    if (kept.outcome === 'not_signed') throw notSigned(kept.missing);
    const { paper } = kept;
    const sheets = await this.framed(tenantId, paper, pages);
    const made = await this.shown(tenantId, paper, sheets);
    const lacks = isPictured || viewsBarred === null ? undefined : viewsBarred;
    return { answer: 'made', paper: { ...made, viewsBarred: lacks } };
  }

  /** A device is waited for only where this person may keep what it takes; `viewsBarred`: why they may not. */
  private async askedForViews(...of: Parameters<StudioDesignViewsService['barred']>) {
    const viewsBarred = await this.views.barred(...of);
    return { waits: viewsBarred === null, viewsBarred };
  }

  /** What a sign was given on, for the screen that shows the design under the signer's name. */
  async signedSheets(reader: LeadReader, designId: string, signId: string): Promise<SignedSheets> {
    await this.papers.reached(reader, designId);
    const sheets = await this.rows.sheetsOfSign(reader.tenantId, designId, signId);
    if (sheets === null) throw new NotFoundException('No such sign.');
    return { sheets: [...sheets] };
  }

  /** `null` while it is printed. */
  async pdf(reader: LeadReader, designId: string, paperId: string): Promise<PaperFile | null> {
    const paper = await this.papers.readable(reader, designId, paperId, 'drawings');
    return this.files.pdf(reader.tenantId, paper);
  }

  /** Written here the first time a person asks. */
  async dxf(reader: LeadReader, designId: string, paperId: string): Promise<PaperFile | null> {
    const { tenantId } = reader;
    const paper = await this.papers.readable(reader, designId, paperId, 'drawings');
    const of = { tenantId, subjectKind: 'design_paper', subjectRef: paperId } as const;
    const kept =
      (await this.documents.kept(tenantId, of.subjectKind, paperId, CAD_COPY)) ??
      (await this.documents.keep({
        ...{ ...of, copy: CAD_COPY, contentType: DXF },
        bytes: await this.told({ designId, paperId }, () => this.cadBytes(tenantId, paper)),
        now: Date.now(),
      }));
    return this.files.link(tenantId, paper, kept, DXF);
  }

  /** The picture of one sheet, from 1; `null` while it is made. */
  async sheetPng(
    reader: LeadReader,
    designId: string,
    paperId: string,
    sheet: number,
  ): Promise<PaperFile | null> {
    const { tenantId } = reader;
    const paper = await this.papers.readable(reader, designId, paperId, 'drawings');
    const name = await this.rows.sheetNameOf(tenantId, paper.content.sheetsId, sheet);
    if (name === null) throw new NotFoundException('No such sheet.');
    return this.files.picture(tenantId, paper, { sheet, name });
  }

  /** The paper a print grant names, with the sheets that are printed; `null`: no such paper, or no grant for it. */
  async printable(paperId: string, grant: string, now: number): Promise<DrawingsPaper | null> {
    const found = await this.files.granted('drawings', paperId, grant, now);
    if (found === null) return null;
    const { tenantId, paper, sheet } = found;
    const sheets = await this.framed(tenantId, paper);
    const printed = sheet === null ? sheets : sheets.slice(sheet - 1, sheet);
    return printed.length === 0 ? null : this.shown(tenantId, paper, printed);
  }

  private async framed(
    tenantId: string,
    { content }: Paper,
    drawn?: readonly DrawingPage[],
  ): Promise<readonly DrawnSheet[]> {
    const [{ formats }, { t }, pages] = await Promise.all([
      this.settings.packOf(tenantId),
      createTranslator(PAPER_LANGUAGE),
      drawn ?? this.rows.pagesOf(tenantId, content.sheetsId),
    ]);
    return drawingsShownOf(t, formats, pages, content);
  }

  private async cadBytes(tenantId: string, paper: Paper): Promise<Uint8Array> {
    const { t } = await createTranslator(PAPER_LANGUAGE);
    const sheets = await this.framed(tenantId, paper);
    const pictured = sheets.some(({ pictures }) => pictures !== undefined);
    return Buffer.from(drawingsDxf(sheets, drawingsPaperWords(t).cadNote(pictured)));
  }

  /** Drawing a design may fail on what is odd in it: the person is told that it did, and the log of which design and why. */
  private async told<Made>(
    of: Readonly<Record<string, string | number>>,
    make: () => Made | Promise<Made>,
  ): Promise<Made> {
    try {
      return await make();
    } catch (error) {
      this.logger.error({ err: error, ...of }, 'the drawings of a design are not made');
      throw error;
    }
  }

  /** As a screen and the printer draw it, the logo and the pictures by addresses that open for some minutes. */
  private async shown(
    tenantId: string,
    { id, content }: Paper,
    sheets: readonly DrawnSheet[],
  ): Promise<DrawingsPaper> {
    const [{ logoUrl }, pictures] = await Promise.all([
      this.papers.companyShown(tenantId, content.company),
      this.views.shownOn(tenantId, content.sheetsId, sheets),
    ]);
    return { id, logoUrl, sheets: [...sheets], pictures, reader: content.reader };
  }
}
