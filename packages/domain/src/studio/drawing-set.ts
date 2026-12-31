import type { PanelMarketFacts } from '../format/panel-facts';
import { documentRead } from './design-drawn';
import { cablesMarked } from './drawing-cables';
import { type CoverAsk, coverDrawing, type SheetListed } from './drawing-cover';
import { drawingFrame } from './drawing-frame';
import { tableGapsOf } from './drawing-gaps';
import { layoutDrawing } from './drawing-layout';
import { lineDrawing } from './drawing-line';
import type { DrawingCode, DrawingPage, DrawingSheet, DrawnSheet } from './drawing-marks';
import { marksOf } from './drawing-pen';
import { tablesPlaced } from './drawing-placed';
import { type PlanAsk, upOf } from './drawing-plan';
import { readOn } from './drawing-read';
import { scheduleDrawing } from './drawing-schedule';
import { siteDrawing } from './drawing-site';
import { stringsDrawing } from './drawing-strings';
import type { DrawingHeadSaid, DrawingWords } from './drawing-words';
import { wayOf } from './panel-cross-ways';
import { roofSceneOf } from './roof-scene-build';
import { roofsWorked } from './roof-worked';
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
  const { facts, latitude, wired, panels, wayInM } = ask;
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
  const stands = electric?.places.stands ?? null;
  const drawings = [
    ...siteDrawing({ ...plan, upDeg, stands }, words),
    ...layoutDrawing(
      {
        ...{ ...plan, upDeg, wayInM, legs: ask.legs, walkM: wayOf(document, panels) },
        gaps: tableGapsOf(document, facts, scene, tables),
      },
      words,
    ),
    ...(electric === null
      ? []
      : [
          ...lineDrawing(electric, words),
          ...stringsDrawing({ ...electric, plan, upDeg }, words),
          ...scheduleDrawing({ ...electric, standards: ask.standards }, words),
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

/** Those sheets with their frames, for the people that `head` names. */
export function drawingsFramed(
  pages: readonly DrawingPage[],
  head: DrawingHeadSaid,
  words: DrawingWords,
): readonly DrawnSheet[] {
  return pages.map((page, i) => {
    const [view] = page.views;
    const frame = drawingFrame({
      ...{ ...head, title: page.title, code: page.code, names: words.names },
      approved: head.approved(page.code),
      ...{ warns: words.warns, status: words.status, madeWith: words.madeWith, none: words.none },
      scale: view === undefined ? words.none : words.ratio(view.scale),
      sheet: words.sheetOf(i + 1, pages.length),
    });
    return { ...page, frame: marksOf('frame', frame) };
  });
}
