import { sheetRoofs } from './drawing-buildings';
import { marksCut } from './drawing-cut';
import type { CableMarked } from './drawing-electric';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import type { DrawingSheet, SheetMark } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { marksOf, type Room } from './drawing-pen';
import { guardsOn, numbersSaid, type PlanAsk, planDrawn, planExtent } from './drawing-plan';
import type { WiringPlaces } from './drawing-read';
import { roomOf, roomsMeet, wordsPlaced } from './drawing-room';
import { stringEndsMarks, stringEndsOf } from './drawing-string-ends';
import { keyDrawn, SIDE_W } from './drawing-string-key';
import { stringColumn } from './drawing-string-lists';
import {
  endsMarks,
  freeMarks,
  numberDrawn,
  optimiserDots,
  type PanelMarks,
  panelMarks,
  pathsMarks,
  unitsMarks,
  waysDrawn,
  waysMarks,
} from './drawing-string-marks';
import {
  optimisedSpots,
  type PanelSpot,
  panelSpotsOf,
  panelsFree,
  type StringPlaced,
  stringsPlaced,
  unitOf,
} from './drawing-string-places';
import { type StringSheet, stringSheets } from './drawing-string-sheets';
import { stackOf } from './drawing-tables';
import {
  acrossOf,
  type Extent,
  extentOf,
  northDrawn,
  ringOn,
  scaleBar,
  scaleFor,
  type ViewPlace,
  viewIn,
} from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { optimisedPanels } from './wiring-optimisers';
import type { WiredAsk, WiringParts } from './wiring-parts';

/** E-03, the string drawing: each string through its panels, its two ends, and where its cables run. */

export interface StringDrawingAsk {
  readonly plan: PlanAsk;
  readonly upDeg: number;
  readonly places: WiringPlaces;
  readonly wired: WiredAsk;
  readonly parts: WiringParts;
  readonly cables: readonly CableMarked[];
}

const TOP = DRAWING_BODY.y + HEADING_H;
/** As far as a plan may go. */
const WINDOW: Room = {
  ...{ x: DRAWING_BODY.x + 3, y: TOP, w: DRAWING_BODY.w - 3 - SIDE_W },
  h: DRAWING_BODY.y + DRAWING_BODY.h - 3 - TOP,
};
/** A sheet with no key beside it goes to the edge. */
const WHOLE: Room = { ...WINDOW, w: DRAWING_BODY.w - 6 };
const inset = ({ x, y, w, h }: Room, by: number, down: number): Room => ({
  ...{ x: x + by, y: y + down, w: w - by * 2, h: h - down * 2 },
});

/** The boxes that the strings go to stand on the sheet while they make its plan at most so many times smaller. */
const SMALLER = 1.5;
/** Past this scale only the first and the last panel of a string have a number. */
const NUMBERS_TO = 150;

/** What all sheets of the drawing read. */
interface Drawn {
  readonly strings: readonly StringPlaced[];
  readonly free: readonly PanelSpot[];
  readonly optimised: ReadonlySet<PanelSpot>;
  /** The strings with no place on any sheet. */
  readonly unplaced: readonly number[];
}

const PART_ROOM = inset(WINDOW, 9, 7);
const WHOLE_ROOM = inset(WINDOW, 18, 4);

/** As far as the panels of some strings reach. */
const reachOf =
  (upDeg: number) =>
  (strings: readonly StringPlaced[]): Extent =>
    extentOf(
      strings.flatMap(({ panels }) => panels.flatMap(({ ring }) => ring)).map(acrossOf(upDeg)),
    );

/** How far a sheet reaches, and at which scale. */
function placeOf(
  { plan, upDeg, places }: StringDrawingAsk,
  { roofs, strings, shows }: StringSheet,
  words: DrawingWords,
): { readonly place: ViewPlace; readonly extent: Extent } {
  const across = acrossOf(upDeg);
  if (shows === 'strings') {
    const extent = reachOf(upDeg)(strings);
    return { place: viewIn(extent, upDeg, scaleFor(extent, PART_ROOM), PART_ROOM), extent };
  }
  const room = WHOLE_ROOM;
  const near = planExtent(plan.document, roofs, upDeg);
  const ends = stringEndsOf({ document: plan.document, places }, strings, 0, words);
  const all = extentOf([
    ...[near.right[0], near.right[1]].flatMap((right, i) => [{ right, up: near.up[i] ?? 0 }]),
    ...ends.flatMap(({ at, others }) => [at, ...others].map(across)),
  ]);
  const extent = scaleFor(all, room) <= scaleFor(near, room) * SMALLER ? all : near;
  return { place: viewIn(extent, upDeg, scaleFor(extent, room), room), extent };
}

/** The number of every panel, or of the first and the last one of each string; of a line, that of its small inverter. */
const numbersMarks = (
  strings: readonly StringPlaced[],
  wired: WiredAsk,
  place: ViewPlace,
): readonly SheetMark[] =>
  marksOf(
    'number',
    strings.flatMap(({ read, panels }) => {
      const unit = unitOf(wired, read);
      return panels.flatMap(({ ring }, i) =>
        place.scale > NUMBERS_TO && i > 0 && i < panels.length - 1
          ? []
          : numberDrawn(`${read.nth}.${Math.floor(i / unit) + 1}`, ringOn(place, ring)),
      );
    }),
  );

/** All that a sheet draws over its roofs and panels, but for its names. */
function stringsOver(
  { strings, optimised }: Pick<Drawn, 'strings' | 'optimised'>,
  { wired }: StringDrawingAsk,
  ways: ReturnType<typeof waysDrawn>,
  marks: PanelMarks,
  place: ViewPlace,
) {
  const small = strings.filter(({ goes }) => goes.to === 'board');
  const dots = strings.flatMap(({ panels }) => panels.filter((spot) => optimised.has(spot)));
  const numbers = numbersMarks(strings, wired, place);
  return {
    has: {
      numbers: numbers.length > 0,
      fewNumbers: strings.length > 0 && place.scale > NUMBERS_TO,
      optimisers: dots.length > 0,
      units: small.length > 0,
    },
    marks: [
      ...waysMarks(ways),
      ...pathsMarks(strings, marks, place),
      ...small.flatMap((line) => unitsMarks(line, unitOf(wired, line.read), marks, place)),
      ...optimiserDots(dots, marks, place),
      ...numbers,
      ...endsMarks(strings, marks, place),
    ],
  };
}

function stringSheet(
  ask: StringDrawingAsk,
  drawn: Drawn,
  { sheet, group }: { readonly sheet: StringSheet; readonly group: readonly number[] },
  words: DrawingWords,
): readonly DrawingSheet[] {
  const { plan, upDeg, places, wired, parts, cables } = ask;
  const { strings, split } = sheet;
  const { place, extent } = placeOf(ask, sheet, words);
  const window = split ? WINDOW : WHOLE;
  const tables = plan.tables.filter(({ ring }) => roomsMeet(roomOf(ringOn(place, ring)), window));
  const roofs = split ? [...new Set([...group, ...sheet.roofs])] : sheet.roofs;
  const on = new Set(roofs);
  const free = drawn.free.filter(
    ({ roof, ring }) => on.has(roof) && roomsMeet(roomOf(ringOn(place, ring)), window),
  );
  const marks = panelMarks(
    tables.flatMap(({ panels, roof }) =>
      panels.slice(0, 1).map((ring) => ({ ring, roof, at: ring[0] ?? { east: 0, north: 0 } })),
    ),
    place,
  );
  const ways = waysDrawn(strings, place);
  const over = stringsOver({ strings, optimised: drawn.optimised }, ask, ways, marks, place);
  const edge = DRAWING_BODY.x + DRAWING_BODY.w;
  const north = northDrawn(upDeg, [edge - 18, DRAWING_BODY.y + 20], words.north);
  const bar = scaleBar(place, [edge - 6, DRAWING_BODY.y + DRAWING_BODY.h - 12], words);
  const taken = wordsPlaced();
  taken.keep([...north, ...bar]);
  const names = stringEndsMarks(
    { document: plan.document, places },
    strings,
    {
      ...{ place, window, ways, taken },
      outlines: plan.document.roofs.map(({ corners }) => ringOn(place, corners)),
      panels: tables.map(({ ring }) => roomOf(ringOn(place, ring))),
    },
    words,
  );
  const base = [
    ...planDrawn({ ...plan, tables }, roofs, place),
    ...freeMarks(free, place),
    ...over.marks,
  ];
  const { blocks, more } = stringColumn(
    {
      ...{ strings, wired, parts, cables, free: free.length, unplaced: drawn.unplaced },
      has: { ...over.has, split, guards: guardsOn(plan.document, roofs).many > 0 },
    },
    words,
  );
  const { line, strings: say } = words.electric;
  const nths = strings.map(({ read }) => read.nth);
  const lines = strings.every(({ goes }) => goes.to === 'board');
  const said = (lines ? line.lines : line.strings)(numbersSaid(nths), nths.length);
  return [
    {
      code: 'E-03',
      page: [
        ...headingDrawn(
          words.title('E-03'),
          nths.length === 0 ? say.noString : `${said}. ${say.down(lines)}`,
          { x: DRAWING_BODY.x + 6, y: DRAWING_BODY.y + 2, w: DRAWING_BODY.w - SIDE_W },
        ),
        ...marksOf('north', north),
        ...marksOf('scale', bar),
        ...(split ? keyDrawn(plan, group, { upDeg, shown: extent }, words) : []),
        ...stackOf(blocks, DRAWING_COLUMN),
      ],
      views: [place.view([...marksCut(base, window), ...names])],
    },
    ...furtherSheets('E-03', more),
  ];
}

/** The string drawing, on as many sheets as its strings take; none where nothing is on a string. */
export function stringsDrawing(
  ask: StringDrawingAsk,
  words: DrawingWords,
): readonly DrawingSheet[] {
  const { plan, upDeg, places, wired, cables } = ask;
  if (plan.tables.length === 0) return [];
  const spots = panelSpotsOf(plan.tables);
  const goes = new Map(
    cables.flatMap(({ goes }) => (goes.from === 'string' ? [[goes.nth, goes] as const] : [])),
  );
  const strings = stringsPlaced(wired, goes, spots, places);
  const placed = new Set(strings.map(({ read }) => read.nth));
  const drawn: Drawn = {
    strings,
    unplaced: wired.read.strings.map(({ nth }) => nth).filter((nth) => !placed.has(nth)),
    free: panelsFree(wired, spots),
    optimised: optimisedSpots(optimisedPanels(wired.wiring), spots),
  };
  const filled = new Set(plan.tables.map(({ roof }) => roof));
  const free = new Set(drawn.free.map(({ roof }) => roof));
  const look = {
    reach: reachOf(upDeg),
    scaleOf: (extent: Extent) => scaleFor(extent, PART_ROOM),
  };
  if (drawn.strings.length === 0) return [];
  return sheetRoofs(plan, upDeg, WHOLE_ROOM).flatMap((group) =>
    stringSheets(group, drawn.strings, { filled, free }, look).flatMap((sheet) =>
      stringSheet(ask, drawn, { sheet, group }, words),
    ),
  );
}
