import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { narrowOf } from './drawing-gaps';
import {
  type LayoutAsk,
  type LayoutShown,
  layoutNotes,
  panelFacts,
  thingsGrid,
  tightFacts,
  whereGrid,
} from './drawing-layout-lists';
import type { DrawingMark, DrawingSheet, SheetMark, Spot } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { namesDrawn } from './drawing-names';
import {
  boxDrawn,
  linesDrawn,
  marksOf,
  type Room,
  roundDrawn,
  shapesDrawn,
  wordsAmid,
} from './drawing-pen';
import { guardsOn, planDrawn, planExtent } from './drawing-plan';
import {
  type Block,
  factsBlock,
  type Grid,
  gridBlock,
  gridRowsIn,
  type LegendRow,
  legendBlock,
  pairsGrid,
  stackHigh,
  stackOf,
} from './drawing-tables';
import { letterTag, thingsNamed } from './drawing-things';
import { northDrawn, ringOn, scaleBar, scaleFor, viewIn } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { buildingsOf } from './roof-buildings';

/** The array layout: every table with its place, every gap, and each thing on the roof with its height. */

/** Room for the lengths round the plan, and for the arrow, the bar and the things at its right. */
const AROUND = { left: 19, right: 13, top: 6, under: 19 };
const SIDE_W = 46;
const THINGS_TOP = 34;
const BAR_H = 24;
/** Past this scale a building has a sheet of its own. */
const SITE_SCALE = 200;

const planRoom = (aside = 0): Room => ({
  x: DRAWING_BODY.x + AROUND.left + aside,
  y: DRAWING_BODY.y + AROUND.top,
  w: DRAWING_BODY.w - AROUND.left - AROUND.right - SIDE_W - aside,
  h: DRAWING_BODY.h - AROUND.top - AROUND.under,
});

/** The roofs of each sheet: the whole site on one, or each building on its own where that shows it larger. */
function sheetRoofs(ask: LayoutAsk): readonly (readonly number[])[] {
  const withTables = new Set(ask.tables.map(({ roof }) => roof));
  const buildings = buildingsOf(ask.document)
    .map(({ members }) => members)
    .filter((members) => members.some((roof) => withTables.has(roof)));
  const all = buildings.flat();
  const scale = scaleFor(planExtent(ask.document, all, ask.upDeg), planRoom());
  // Roofs that stand on each other in a ring are of no building.
  if (buildings.length === 0) return [[...withTables]];
  return buildings.length < 2 || scale <= SITE_SCALE ? [all] : buildings;
}

/** The place that the list of tables measures from. */
const markDrawn = ([x, y]: Spot): readonly DrawingMark[] => [
  roundDrawn({ ink: 'size', fill: 'paper', wide: 0.3 }, [x, y], 1.6),
  linesDrawn('size', 0.3, [
    [
      [x - 2.8, y],
      [x + 2.8, y],
    ],
    [
      [x, y - 2.8],
      [x, y + 2.8],
    ],
  ]),
];

const amid = ({ x, y, w, h }: Room): Spot => [x + w / 2, y + h / 2];

function layoutLegend(
  walkM: number,
  has: Readonly<Record<'lettered' | 'tight' | 'small' | 'guards', boolean>>,
  { layout, legend, lengthUnit }: DrawingWords,
): Block {
  const rows: readonly (LegendRow | null)[] = [
    has.small
      ? null
      : {
          says: layout.tableNumber,
          drawn: (room) => [
            roundDrawn({ ink: 'panel', fill: 'paper', wide: 0.3 }, amid(room), 2.6),
            wordsAmid('1', amid(room), 3.4, { bold: true }),
          ],
        },
    has.small
      ? {
          says: layout.lineNumbers,
          drawn: (room) => [wordsAmid('1–5', amid(room), 3.4)],
        }
      : null,
    has.lettered ? { says: layout.aThing, drawn: (room) => letterTag('A', amid(room)) } : null,
    has.tight
      ? {
          says: layout.gapUnder(lengthUnit(walkM)),
          drawn: (room) => [boxDrawn({ ink: 'tight', fill: 'tight', wide: 0 }, room)],
        }
      : null,
    has.guards
      ? { says: layout.guard, drawn: (room) => [boxDrawn({ ink: 'guard', wide: 0.3 }, room)] }
      : null,
    { says: layout.mark, drawn: (room) => markDrawn(amid(room)) },
  ];
  return legendBlock(
    legend,
    rows.flatMap((row) => row ?? []),
  );
}

/** Past this many narrow gaps with no room on the plan, they stand on a sheet of their own. */
const TIGHT_MAX = 5;

function layoutSheets(
  ask: LayoutAsk,
  roofs: readonly number[],
  words: DrawingWords,
): readonly DrawingSheet[] {
  const { upDeg, walkM } = ask;
  const on = new Set(roofs);
  const shown: LayoutShown = {
    roofs,
    tables: ask.tables.filter(({ roof }) => on.has(roof)),
    gaps: ask.gaps.filter(({ roof }) => on.has(roof)),
  };
  const things = thingsNamed(ask, roofs, words);
  const extent = planExtent(ask.document, roofs, upDeg);
  const placed = (aside: number) => {
    const room = planRoom(aside);
    return viewIn(extent, upDeg, scaleFor(extent, room), room);
  };
  const first = placed(0);
  const wide = namesDrawn(ask, shown, things, first, words).aside;
  const place = wide === 0 ? first : placed(wide);
  const named = namesDrawn(ask, shown, things, place, words);

  const narrow = shown.gaps.flatMap((gap) => narrowOf(gap, walkM));
  const fields = marksOf('narrow', [
    shapesDrawn(
      { ink: 'tight', fill: 'tight', wide: 0 },
      narrow.map((ring) => ringOn(place, ring)),
    ),
  ]);
  const facts = panelFacts(ask, shown, words);
  const has = {
    lettered: things.some(({ tag }) => tag !== null),
    tight: narrow.length > 0,
    small: named.aside > 0,
    guards: guardsOn(ask.document, roofs).many > 0,
  };
  const tight = tightFacts(named.unsaid, words);
  const tightHere = tight.length > 0 && tight.length <= TIGHT_MAX;
  const legend = layoutLegend(walkM, has, words);
  const under = [
    ...(tightHere ? [factsBlock(words.layout.tight, tight)] : []),
    layoutNotes(ask, shown, words),
  ];
  const corner = { right: extent.right[0], up: extent.up[0] };
  const where = whereGrid(shown.tables, place, corner, words);
  const list = thingsGrid(things, words);
  const aside = { x: DRAWING_BODY.x + DRAWING_BODY.w - SIDE_W - 2, w: SIDE_W };
  const asideH = DRAWING_BODY.h - THINGS_TOP - BAR_H;
  const listHere = list.rows.length <= gridRowsIn(asideH);
  const lists = listHere && things.length > 0 ? [gridBlock(list)] : [];
  // The legend gives its place to the list of tables where that makes room for all of it.
  const freeWith = (blocks: readonly Block[]) => DRAWING_COLUMN.h - stackHigh(blocks) - 3;
  const fitsWith = (blocks: readonly Block[]) =>
    where.rows.length <= gridRowsIn(freeWith([facts.block, ...blocks]));
  const legendHere = fitsWith([legend, ...under]) || stackHigh([...lists, legend]) > asideH;
  const below = legendHere ? [legend, ...under] : under;
  const whereHere = fitsWith(below);
  const more: readonly Grid[] = [
    ...(whereHere ? [] : [where]),
    ...(listHere ? [] : [list]),
    ...facts.more,
    ...(tight.length <= TIGHT_MAX ? [] : [pairsGrid(words.layout.tight, tight)]),
  ];
  const north: Spot = [aside.x + aside.w / 2, DRAWING_BODY.y + 20];
  const bar: Spot = [aside.x + aside.w, DRAWING_BODY.y + DRAWING_BODY.h - 12];
  const plan: readonly SheetMark[] = [
    ...planDrawn(ask, roofs, place, narrow.length === 0 ? [] : fields),
    ...marksOf('start', markDrawn(place.spot(corner))),
    ...named.marks,
  ];
  return [
    {
      code: 'G-03',
      page: [
        ...marksOf('north', northDrawn(upDeg, north, words.north)),
        ...stackOf([...lists, ...(legendHere ? [] : [legend])], {
          ...{ ...aside, y: DRAWING_BODY.y + THINGS_TOP },
        }),
        ...marksOf('scale', scaleBar(place, bar, words)),
        ...stackOf(
          [facts.block, ...(whereHere ? [gridBlock(where)] : []), ...below],
          DRAWING_COLUMN,
        ),
      ],
      views: [place.view(plan)],
    },
    ...furtherSheets('G-03', more),
  ];
}

/** The array layout, on as many sheets as the site takes; none where no panel has a place. */
export const layoutDrawing = (ask: LayoutAsk, words: DrawingWords): readonly DrawingSheet[] =>
  ask.tables.length === 0
    ? []
    : sheetRoofs(ask).flatMap((roofs) => layoutSheets(ask, roofs, words));
