import { sheetRoofs } from './drawing-buildings';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import {
  type LoadsAsk,
  loadsNotes,
  materialFacts,
  placeFacts,
  roofFacts,
} from './drawing-loads-facts';
import { fillBlock, roofsGrid, tablesGrid } from './drawing-loads-lists';
import { type LoadsShown, loadsPlan } from './drawing-loads-plan';
import {
  type FootLoaded,
  type LoadsSeen,
  loadsSeen,
  type TableLoaded,
  walksOn,
} from './drawing-loads-seen';
import type { DrawingSheet, SheetMark } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { marksOf, type Room, wordsDrawn } from './drawing-pen';
import { planExtent } from './drawing-plan';
import type { Presses, StandsOn } from './drawing-steel-words';
import { type Block, type Grid, gridBlock, gridRowsIn, stackHigh, stackOf } from './drawing-tables';
import { northDrawn, scaleBar, scaleFor, viewIn } from './drawing-view';
import type { DrawingWords } from './drawing-words';

/** S-06, the loads: what the panels, the steel and the blocks weigh on each leg, each table and each roof. */

const LEFT = DRAWING_BODY.x + 6;
const TOP = DRAWING_BODY.y + 2;
const FOOT = DRAWING_BODY.y + DRAWING_BODY.h;
const LISTS_W = 128;
const LISTS_X = DRAWING_BODY.x + DRAWING_BODY.w - LISTS_W - 6;
/** Under the plan: the bar, the arrow, and what presses under one foot. */
const UNDER_H = 56;
/** For the numbers of the lines of tables, where the tables are too small for one each. */
const ASIDE = 14;
const PLAN: Room = {
  ...{ x: LEFT, y: TOP + HEADING_H + 2 },
  ...{ w: LISTS_X - LEFT - 8, h: DRAWING_BODY.h - HEADING_H - UNDER_H - 6 },
};
const BESIDE = 3;

const standsOn = (feet: readonly FootLoaded[], ground: boolean): StandsOn => {
  if (feet.some(({ leg }) => !leg)) return 'foot';
  return ground ? 'post' : 'leg';
};

/** What stands over the plan: whose kilos these are, and what the blocks add. */
function headOf(
  feet: readonly FootLoaded[],
  {
    shows,
    on,
    walks,
  }: { readonly shows: LoadsShown; readonly on: StandsOn; readonly walks: boolean },
  { steel }: DrawingWords,
): readonly [string, string] {
  const { loads } = steel;
  if (shows === 'tables') return [loads.tables.title, loads.tooMany];
  const title = loads[shows](on);
  const blocks = feet.flatMap(({ block }) => (block > 0 ? [block] : []));
  const come =
    blocks.length === 0
      ? []
      : [loads.blocksCome(Math.min(...blocks), Math.max(...blocks), blocks.length === feet.length)];
  return [title, [loads.counts(walks), ...come].join(' ')];
}

const LINE = 5;

/** What the heaviest foot of each kind presses on, and how hard. */
function underFeet(feet: readonly FootLoaded[], { steel }: DrawingWords): readonly SheetMark[] {
  const { under } = steel.loads;
  const heaviest = (of: Presses): readonly FootLoaded[] => {
    const all = feet.filter(({ presses }) => presses === of);
    return all.length === 0
      ? []
      : [all.reduce((most, one) => (one.kg + one.block > most.kg + most.block ? one : most))];
  };
  const lines = (['block', 'share', 'plate', 'foot'] as const).flatMap(heaviest).flatMap((foot) => {
    const kg = foot.kg + foot.block;
    if (foot.presses === 'foot') return [under.takes('foot', kg, null)];
    const joined = foot.presses === 'share';
    const m2 = joined ? foot.m2 : foot.sides[0] * foot.sides[1];
    const size = joined ? under.area(m2) : under.size(...foot.sides);
    return [under.takes(foot.presses, kg, size), under.presses(Math.round(kg / m2))];
  });
  const y = FOOT - UNDER_H + 22;
  return lines.length === 0
    ? []
    : marksOf('note', [
        wordsDrawn(under.title, [LEFT, y], 4.4, { bold: true }),
        ...lines.map((line, i) => wordsDrawn(line, [LEFT, y + 6 + i * LINE], 3.6)),
      ]);
}

/** What stands on some roofs. */
const seenOn = ({ tables, feet }: LoadsSeen, roofs: readonly number[]): LoadsSeen => ({
  tables: tables.filter(({ roof }) => roofs.includes(roof)),
  feet: feet.filter(({ roof }) => roofs.includes(roof)),
});

/** The sheets of one building; `elsewhere`: the tables of those that have no sheet, for its notes. */
function loadsSheets(
  ask: LoadsAsk,
  seen: LoadsSeen,
  [roofs, elsewhere]: readonly [readonly number[], readonly TableLoaded[]],
  words: DrawingWords,
): readonly DrawingSheet[] {
  const { document, upDeg, mount, steel } = ask;
  const { loads } = words.steel;
  const extent = planExtent(document, roofs, upDeg);
  const planIn = (room: Room) => {
    const place = viewIn(extent, upDeg, scaleFor(extent, room), room);
    return { place, plan: loadsPlan(ask, roofs, seen, place) };
  };
  const wide = planIn(PLAN);
  const { place, plan } =
    wide.plan.shows === 'tables' ? planIn({ ...PLAN, x: PLAN.x + ASIDE, w: PLAN.w - ASIDE }) : wide;
  const stands = standsOn(seen.feet, mount === 'ground');
  const [title, under] = headOf(
    seen.feet,
    { shows: plan.shows, on: stands, walks: walksOn(seen.feet, steel) },
    words,
  );
  const tables = tablesGrid(seen, { legs: plan.shows !== 'each', on: stands }, words);
  const roofList = mount === 'ground' ? null : roofsGrid(document, seen.tables, words);
  const below: readonly Block[] = [
    ...(roofList === null || roofList.rows.length === 0 ? [] : [gridBlock(roofList)]),
    fillBlock(words, mount === 'ground'),
  ];
  const free = DRAWING_BODY.h - 8 - stackHigh(below) - 6;
  const listed = tables.rows.length <= gridRowsIn(free);
  const short: Grid = { ...tables, title: loads.tables.next, rows: tables.rows.slice(-1) };
  const carry = [...new Set(seen.tables.map(({ roof }) => roof))].sort((a, b) => a - b);
  const facts = [
    placeFacts(ask, carry, words),
    ...(mount === 'ground' ? [] : [roofFacts(ask, carry, words)]),
    materialFacts(ask, words),
    loadsNotes(ask, { ...seen, tables: [...seen.tables, ...elsewhere] }, roofs, words),
  ];
  const barY = FOOT - UNDER_H + 6;
  return [
    {
      code: 'S-06',
      page: [
        ...headingDrawn(title, under, { x: LEFT, y: TOP, w: PLAN.w }),
        ...marksOf('scale', scaleBar(place, [LEFT + 44, barY], words)),
        ...marksOf('note', [
          ...(plan.shows === 'tables'
            ? []
            : [wordsDrawn(loads.beside(stands), [LEFT + 56, barY], 3.6, { ink: 'soft' })]),
          wordsDrawn(loads.only, [LEFT + 56, barY + 5], 3.6, { ink: 'soft' }),
        ]),
        ...underFeet(seen.feet, words),
        ...marksOf('north', northDrawn(upDeg, [LISTS_X - 18, FOOT - 14], words.north)),
        ...stackOf([gridBlock(listed ? tables : short), ...below], {
          ...{ x: LISTS_X, y: DRAWING_BODY.y + 6, w: LISTS_W },
        }),
        ...stackOf(facts, DRAWING_COLUMN),
      ],
      views: [place.view(plan.marks)],
    },
    ...(listed ? [] : furtherSheets('S-06', [tables], BESIDE)),
  ];
}

/** The loads, a sheet for each building whose tables have their steel. */
export function loadsDrawing(ask: LoadsAsk, words: DrawingWords): readonly DrawingSheet[] {
  const seen = loadsSeen(ask, ask.steel);
  const buildings = sheetRoofs(ask, ask.upDeg, PLAN).map(
    (roofs) => [roofs, seenOn(seen, roofs)] as const,
  );
  const bare = buildings.flatMap(([, { tables, feet }]) => (feet.length === 0 ? tables : []));
  return buildings
    .filter(([, { feet }]) => feet.length > 0)
    .flatMap(([roofs, own], i) => loadsSheets(ask, own, [roofs, i === 0 ? bare : []], words));
}
