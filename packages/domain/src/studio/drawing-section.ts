import type { Coordinate } from '../format/areas';
import { buildingsWithTables } from './drawing-buildings';
import { DRAWING_BODY, DRAWING_COLUMN, DRAWING_WHOLE } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import type { SteelAsked } from './drawing-loads-seen';
import type { DrawingSheet, SheetMark, Spot } from './drawing-marks';
import { columnFits } from './drawing-more';
import { linesDrawn, marksOf, type Room, shapesDrawn, wordsAmid } from './drawing-pen';
import { type PlanAsk, planExtent } from './drawing-plan';
import { type HouseBreak, placeBroken, upBroken } from './drawing-section-break';
import { cornersOfRoof } from './drawing-section-cut';
import { heightFacts, rowFacts, sectionLegend, sectionNotes } from './drawing-section-lists';
import { type RowsTold, rowPairs, rowsDrawn, rowsTold } from './drawing-section-rows';
import { type SectionSeen, sectionSeen } from './drawing-section-seen';
import { lanesHigh } from './drawing-section-sizes';
import { sectionDrawn } from './drawing-section-views';
import { fromSide } from './drawing-side';
import { stackOf } from './drawing-tables';
import { acrossOf, extentOf, groundAt, ringOn, scaleBar, scaleFor, viewIn } from './drawing-view';
import type { DrawingWords } from './drawing-words';

/** G-04, the sections: each building cut once through the most of its tables, with two of its rows close up. */

interface SectionAsk {
  readonly plan: PlanAsk;
  /** The way that looks up the plans of the design. */
  readonly upDeg: number;
  /** `null`: the steel is not made. */
  readonly steel: SteelAsked | null;
  /** `null`: the site has no place on the map. */
  readonly place: Coordinate | null;
}

const LEFT = DRAWING_BODY.x + 6;
const EDGE = DRAWING_BODY.x + DRAWING_BODY.w;
const TOP = DRAWING_BODY.y + 2;
const FOOT = DRAWING_BODY.y + DRAWING_BODY.h;
/** Over the section: where it is cut, and beside that two rows close up, with their lengths under them. */
const KEY: Room = { x: LEFT + 6, y: TOP + HEADING_H + 5, w: 56, h: 40 };
const KEY_FOOT = KEY.y + KEY.h + 7;
const ROWS: Room = { x: LEFT + 112, y: TOP + HEADING_H, w: 170, h: 74 };
const ROWS_X = LEFT + 100;
const ROWS_UNDER = 16;
/** At the left of the section, for the heights of its edge; at the right, for all of its heights. */
const EDGE_W = 20;
const HEIGHTS_W = 48;
/** Over the section, for the numbers of its tables. */
const NUMBERS_H = 7;

const ARROW = 2.2;
const PAST = 3;

/** The building from above with the line of its cut, and at both ends the way that a person looks. */
function keyDrawn(
  { plan, roofs, cut }: Pick<SectionSeen, 'plan' | 'roofs' | 'cut'>,
  upDeg: number,
  letter: string,
): readonly SheetMark[] {
  const extent = planExtent(plan.document, roofs, upDeg);
  const place = viewIn(extent, upDeg, scaleFor(extent, KEY), KEY);
  const see = fromSide(cut.upDeg);
  const { right } = extentOf(
    roofs.flatMap((i) => cornersOfRoof(plan.document, i)).map((at) => see({ ...at, up: 0 })),
  );
  const ground = groundAt(cut.upDeg);
  const past = PAST / place.k;
  const ends = [right[0] - past, right[1] + past].map((at) =>
    place.put(ground({ right: at, up: cut.atM })),
  );
  const look = acrossOf(upDeg)(ground({ right: 0, up: 1 }));
  const zero = acrossOf(upDeg)(ground({ right: 0, up: 0 }));
  const [goes, down] = [look.right - zero.right, zero.up - look.up];
  const tables = plan.tables.map(({ ring }) => ringOn(place, ring));
  const arrow = ([x, y]: Spot): readonly Spot[] => [
    [x + goes * ARROW * 1.6, y + down * ARROW * 1.6],
    [x - down * ARROW * 0.7, y + goes * ARROW * 0.7],
    [x + down * ARROW * 0.7, y - goes * ARROW * 0.7],
  ];
  return [
    ...marksOf('roof', [
      shapesDrawn(
        { ink: 'ink', fill: 'floor', wide: 0.25 },
        roofs.map((i) => ringOn(place, cornersOfRoof(plan.document, i))),
      ),
    ]),
    ...marksOf('panel', [shapesDrawn({ ink: 'panel', fill: 'glass', wide: 0.08 }, tables)]),
    ...marksOf('size', [
      linesDrawn('size', 0.4, [ends], true),
      shapesDrawn({ ink: 'size', fill: 'size', wide: 0 }, ends.map(arrow)),
      ...ends.map(([x, y]) =>
        wordsAmid(letter, [x - goes * ARROW * 1.6, y - down * ARROW * 1.6], 3.6, {
          ...{ bold: true, ink: 'size' },
        }),
      ),
    ]),
  ];
}

/** The section under `y`, as large as it can stand there with the lengths under it; a tall house is broken where that makes it larger. */
function sectionIn(seen: SectionSeen, y: number, words: DrawingWords) {
  const { right, up } = seen.extent;
  const room: Room = {
    ...{ x: LEFT + EDGE_W, y: y + NUMBERS_H },
    ...{ w: EDGE - LEFT - EDGE_W - HEIGHTS_W, h: FOOT - y - NUMBERS_H - 4 },
  };
  const viewAt = (breaks: readonly HouseBreak[], h: number) => {
    const extent = { right, up: up.map(upBroken(breaks)) as [number, number] };
    const place = viewIn(extent, 0, scaleFor(extent, { w: room.w, h }), { ...room, h });
    return placeBroken(place, breaks);
  };
  const placed = (breaks: readonly HouseBreak[]) =>
    viewAt(breaks, room.h - lanesHigh(seen, viewAt(breaks, room.h), words));
  const [whole, broken] = [placed([]), placed(seen.breaks)];
  const breaks = broken.scale < whole.scale ? seen.breaks : [];
  const place = breaks.length > 0 ? broken : whole;
  const { marks, numbered } = sectionDrawn(seen, place, { breaks, heightsWide: HEIGHTS_W }, words);
  return { place, numbered, broken: breaks.length > 0, view: place.view(marks) };
}

/** Two rows close up, and how far down the sheet they reach. */
function rowsIn(seen: SectionSeen, told: RowsTold, words: DrawingWords) {
  const { place, foot, marks } = rowsDrawn(seen, told, ROWS, words);
  return {
    view: place.view(marks),
    foot: foot + ROWS_UNDER,
    page: headingDrawn(words.steel.section.rows.title, words.ratio(place.scale), {
      ...{ x: ROWS_X, y: TOP, w: EDGE - ROWS_X - 6 },
    }),
  };
}

function sectionSheets(
  { plan, upDeg, steel, place: site }: SectionAsk,
  roofs: readonly number[],
  words: DrawingWords,
): readonly DrawingSheet[] {
  const { section } = words.steel;
  const seen = sectionSeen(plan, steel, roofs, words);
  const { cut } = seen;
  const pairs = rowPairs(seen);
  const told = rowsTold(pairs, site, seen);
  const rows = told === null ? null : rowsIn(seen, told, words);
  const { place, view, ...drawn } = sectionIn(seen, Math.max(KEY_FOOT, rows?.foot ?? 0), words);
  const blocks = [
    heightFacts(seen, words),
    rowFacts(seen, pairs, told, words),
    sectionLegend(seen, words),
    sectionNotes(seen, { told, ...drawn }, words),
  ];
  const [here, further] = columnFits(blocks, DRAWING_COLUMN.h);
  const sheet: DrawingSheet = {
    code: 'G-04',
    page: [
      ...headingDrawn(section.title, section.under(cut.upDeg - 90, cut.upDeg + 90, cut.upDeg), {
        ...{ x: LEFT, y: TOP, w: ROWS_X - LEFT - 6 },
      }),
      ...keyDrawn(seen, upDeg, section.letter),
      ...(rows?.page ?? []),
      ...marksOf('scale', scaleBar(place, [EDGE - 4, FOOT - 9], words)),
      ...stackOf(here, DRAWING_COLUMN),
    ],
    views: [view, ...(rows === null ? [] : [rows.view])],
  };
  if (further.length === 0) return [sheet];
  const list = stackOf(further, { ...DRAWING_WHOLE, w: DRAWING_COLUMN.w });
  return [sheet, { code: 'G-04', views: [], page: list }];
}

/** The sections of a design; none where no table stands. */
export const sectionDrawing = (ask: SectionAsk, words: DrawingWords): readonly DrawingSheet[] =>
  buildingsWithTables(ask.plan).flatMap((roofs) => sectionSheets(ask, roofs, words));
