import type { MarketSigns } from '../format/drawing-facts';
import type { PanelMarketFacts } from '../format/panel-facts';
import { documentRead } from './design-drawn';
import { cablesMarked } from './drawing-cables';
import { clientDrawing } from './drawing-client';
import { type CoverAsk, coverDrawing, type SheetListed } from './drawing-cover';
import { earthDrawing } from './drawing-earth';
import { equipmentLayout } from './drawing-equipment-layout';
import { drawingFrame } from './drawing-frame';
import { gaDrawing } from './drawing-ga';
import { tableGapsOf } from './drawing-gaps';
import { layoutDrawing } from './drawing-layout';
import { lightningDrawing } from './drawing-lightning';
import { lineDrawing, needsTransformer } from './drawing-line';
import { loadsDrawing } from './drawing-loads';
import type { SteelAsked } from './drawing-loads-seen';
import type { DrawingCode, DrawingPage, DrawingSheet, DrawnSheet } from './drawing-marks';
import { marksOf } from './drawing-pen';
import { tablesPlaced } from './drawing-placed';
import { type PlanAsk, upOf } from './drawing-plan';
import { readOn } from './drawing-read';
import { scheduleDrawing } from './drawing-schedule';
import { sectionDrawing } from './drawing-section';
import { settingDrawing } from './drawing-setting';
import { signsDrawing } from './drawing-signs';
import { siteDrawing } from './drawing-site';
import { stringsDrawing } from './drawing-strings';
import type { DrawingHeadSaid, DrawingWords } from './drawing-words';
import { wayOf } from './panel-cross-ways';
import { roofSceneOf } from './roof-scene-build';
import { roofsWorked } from './roof-worked';
import { feedsNothing } from './wiring-lines';
import { phasedParts, type WiredAsk, wiringPartsOf } from './wiring-parts';

/**
 * Every drawing of a design, and the frame of each: made of the design and of what its steps worked out, with no
 * screen, so a page of the app and a server draw the same.
 */

/** What the drawings read of the design and of the market. */
export interface DrawingAsk extends Omit<CoverAsk, 'scene' | 'tables'> {
  readonly latitude: number;
  readonly panels: Pick<PanelMarketFacts, 'wayM'>;
  /** How wide the market's way to the stairs is, in metres; `null`: it asks none. */
  readonly wayInM: number | null;
  readonly signs: MarketSigns;
  /** `null`: the steel is not made. */
  readonly steel: SteelAsked | null;
  /** The concrete of a block, by its grade. */
  readonly concrete: string;
}

/** The sheets as the list of the cover has them: each drawing once, with how many sheets it is on. */
function listedOf(sheets: readonly DrawingSheet[], words: DrawingWords): readonly SheetListed[] {
  const many = new Map<DrawingCode, number>();
  for (const { code } of sheets) many.set(code, (many.get(code) ?? 0) + 1);
  return [...many].map(([code, count]) => ({ code, title: words.title(code), many: count }));
}

/** What the electrical drawings say alike: the parts of the wiring, and its cables by their marks. */
function electricOf(wired: WiredAsk) {
  const phased = phasedParts(wired);
  return { phased, parts: wiringPartsOf(wired, phased), cables: cablesMarked(wired, phased) };
}

/** The sheets of a design in their order, with no frame yet. */
export function drawingPagesOf(ask: DrawingAsk, words: DrawingWords): readonly DrawingPage[] {
  const { facts, latitude, wired, panels, wayInM, mount, standards, signs, yearKwh, steel } = ask;
  const document = documentRead(ask.document, facts);
  const scene = roofSceneOf(document, facts, roofsWorked(document, facts, latitude));
  const tables = tablesPlaced(document, scene);
  const plan: PlanAsk = { document, facts, scene, tables };
  const upDeg = upOf(document, tables);
  const electric = wired && {
    ...{ document: ask.document, site: ask.site, wired },
    ...electricOf(wired),
    places: readOn(wired.cables, { shown: ask.document, read: document }, facts),
  };
  // With no inverter there is nothing to switch off, and nothing to tell a customer.
  const powered = wired !== null && !feedsNothing(wired);
  const drawings = [
    ...siteDrawing({ ...plan, upDeg, places: electric?.places ?? null }, words),
    ...layoutDrawing(
      {
        ...{ ...plan, upDeg, wayInM, legs: ask.legs, walkM: wayOf(document, panels) },
        gaps: tableGapsOf(document, facts, scene, tables),
      },
      words,
    ),
    ...sectionDrawing({ plan, upDeg, steel, place: ask.site.pin }, words),
    ...(mount === 'ground'
      ? settingDrawing(
          {
            ...{ ...plan, upDeg, steel, pin: ask.site.pin },
            transformer: electric !== null && needsTransformer(electric),
          },
          words,
        )
      : []),
    ...(electric === null
      ? []
      : [
          ...(powered ? clientDrawing({ ...electric, yearKwh }, words) : []),
          ...lineDrawing(electric, words),
          ...stringsDrawing({ ...electric, plan, upDeg }, words),
          ...equipmentLayout({ ...electric, plan, upDeg }, words),
          ...earthDrawing({ ...electric, plan, upDeg }, words),
          ...lightningDrawing({ ...electric, plan, upDeg }, words),
          ...scheduleDrawing({ ...electric, standards }, words),
          ...(powered
            ? signsDrawing({ ...electric, plan, upDeg, mount, standards, signs }, words)
            : []),
        ]),
    ...(steel === null
      ? []
      : [
          ...gaDrawing({ ...ask, ...plan, steel }, words),
          ...loadsDrawing({ ...ask, ...plan, steel, upDeg }, words),
        ]),
  ];
  const cover = coverDrawing({ ...ask, ...plan }, listedOf(drawings, words), words);
  const sheets = [cover, ...drawings];
  return sheets.map((sheet) => {
    const alike = sheets.filter(({ code }) => code === sheet.code);
    const part = alike.length === 1 ? null : words.sheetOf(alike.indexOf(sheet) + 1, alike.length);
    return { ...sheet, title: words.title(sheet.code), part };
  });
}

/** The scale of a sheet; where its views have different ones, each says its own. */
function scaleSaid({ views }: Pick<DrawingPage, 'views'>, words: DrawingWords): string {
  const [scale, ...others] = new Set(views.map((view) => view.scale));
  if (scale === undefined) return words.none;
  return others.length === 0 ? words.ratio(scale) : words.asShown;
}

/** Those sheets with their frames, for the people that `head` names. */
export function drawingsFramed(
  pages: readonly DrawingPage[],
  head: DrawingHeadSaid,
  words: DrawingWords,
): readonly DrawnSheet[] {
  return pages.map((page, i) => {
    const frame = drawingFrame({
      ...{ ...head, title: page.title, code: page.code, names: words.names },
      approved: head.approved(page.code),
      ...{ warns: words.warns, status: words.status, madeWith: words.madeWith, none: words.none },
      scale: scaleSaid(page, words),
      sheet: words.sheetOf(i + 1, pages.length),
    });
    return { ...page, frame: marksOf('frame', frame) };
  });
}
