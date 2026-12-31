import { buildingsWithTables } from './drawing-buildings';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import { legsFacts, legsLegend, legsNotes } from './drawing-legs-facts';
import { feetGrid, tablesStoodGrid } from './drawing-legs-lists';
import { legsPlan } from './drawing-legs-plan';
import { type SteelStood, steelStood } from './drawing-legs-seen';
import { STOOD_ON } from './drawing-legs-words';
import type { LoadsAsk } from './drawing-loads-facts';
import { type LoadsSeen, loadsSeen } from './drawing-loads-seen';
import type { DrawingSheet } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { marksOf, type Room } from './drawing-pen';
import { planExtent } from './drawing-plan';
import { type Grid, gridBlock, stackHigh, stackOf } from './drawing-tables';
import { northDrawn, scaleBar, scaleFor, viewIn } from './drawing-view';
import type { DrawingWords } from './drawing-words';

/** S-02, the foundation layout: where each leg stands, from the corner of its roof; the rail plan of a roof with no legs. */

const LEFT = DRAWING_BODY.x + 6;
const TOP = DRAWING_BODY.y + 2;
const FOOT = DRAWING_BODY.y + DRAWING_BODY.h;
/** Under the plan: the bar of its scale, and the arrow. */
const UNDER_H = 22;
/** Beside it: the numbers of the lines of tables, and a corner's letter. */
const ASIDE = 12;
const PLAN: Room = {
  ...{ x: LEFT + ASIDE, y: TOP + HEADING_H + 2 },
  ...{ w: DRAWING_BODY.w - ASIDE * 2 - 6, h: DRAWING_BODY.h - HEADING_H - UNDER_H - 8 },
};
const BESIDE = 4;

/** The lists that the column has room for beside what always stands there, and the others. */
function listsIn(lists: readonly Grid[], taken: number) {
  const here: Grid[] = [];
  let high = taken;
  for (const list of lists) {
    const more = stackHigh([gridBlock(list)]) + APART;
    if (high + more > DRAWING_COLUMN.h) break;
    high += more;
    here.push(list);
  }
  return { here, further: lists.slice(here.length) };
}
const APART = 3;

/** The sheets of one building; `left`: the tables its notes answer for. */
function legsSheets(
  ask: LoadsAsk,
  roofs: readonly number[],
  { tables: stood, carried, bars }: SteelStood,
  { seen, left }: { seen: LoadsSeen; left: LoadsSeen['tables'] },
  words: DrawingWords,
): readonly DrawingSheet[] {
  const { document, upDeg } = ask;
  const { legs } = words.steel;
  const extent = planExtent(document, roofs, upDeg);
  const place = viewIn(extent, upDeg, scaleFor(extent, PLAN), PLAN);
  const numbers = new Set(stood.map(({ number }) => number));
  const shown = {
    ...{ stood, placed: ask.tables.filter(({ roof }) => roofs.includes(roof)) },
    bars: roofs.flatMap((roof) => bars.get(roof) ?? []),
  };
  const plan = legsPlan(ask, roofs, shown, place, words);
  const own = { ...seen, feet: seen.feet.filter(({ table }) => numbers.has(table)) };
  const lists = [
    ...STOOD_ON.flatMap((on) => {
      const those = stood.filter((table) => table.on === on);
      return those.length === 0 ? [] : [tablesStoodGrid(those, on, words)];
    }),
    ...[feetGrid(stood, words)].flatMap((grid) => grid ?? []),
  ];
  const facts = legsFacts(ask, stood, own, words);
  const beside = (next: boolean) => [
    legsLegend(stood, plan, words),
    legsNotes(
      { stood, carried, left },
      {
        ...{ blocks: own.feet.some(({ block }) => block > 0), next },
        noBars: shown.bars.length > 0 && !plan.bars,
      },
      words,
    ),
  ];
  const { here, further } = listsIn(lists, stackHigh([facts, ...beside(true)]));
  const barY = FOOT - 10;
  return [
    {
      code: 'S-02',
      page: [
        ...headingDrawn(
          legs.title(stood.some(({ on }) => on === 'legs') ? 'legs' : 'holders'),
          legs.under,
          {
            ...{ x: LEFT, y: TOP, w: DRAWING_BODY.w - 12 },
          },
        ),
        ...marksOf('scale', scaleBar(place, [LEFT + 44, barY], words)),
        ...marksOf(
          'north',
          northDrawn(upDeg, [DRAWING_BODY.x + DRAWING_BODY.w - 14, FOOT - 14], words.north),
        ),
        ...stackOf(
          [facts, ...here.map((grid) => gridBlock(grid)), ...beside(further.length > 0)],
          DRAWING_COLUMN,
        ),
      ],
      views: [place.view(plan.marks)],
    },
    ...(further.length === 0 ? [] : furtherSheets('S-02', further, BESIDE)),
  ];
}

/** Where the feet stand, a sheet for each building whose tables meet their roof. */
export function legsDrawing(ask: LoadsAsk, words: DrawingWords): readonly DrawingSheet[] {
  const [stood, seen] = [steelStood(ask), loadsSeen(ask, ask.steel)];
  const roofOf = new Map(ask.tables.map(({ number, roof }) => [number, roof]));
  const buildings = buildingsWithTables(ask).map((roofs) => {
    const isHere = (number: number) => roofs.includes(roofOf.get(number) ?? -1);
    const tables = stood.tables.filter(({ number }) => isHere(number));
    return { roofs, isHere, tables, carried: stood.carried.filter(isHere) };
  });
  const shown = buildings.filter(({ tables }) => tables.length > 0);
  const bare = buildings.filter(({ tables }) => tables.length === 0);
  return shown.flatMap(({ roofs, isHere, ...own }, i) => {
    // The first sheet answers for a building that has none.
    const answers = [isHere, ...(i === 0 ? bare.map((building) => building.isHere) : [])];
    const left = seen.tables.filter(({ number }) => answers.some((of) => of(number)));
    return legsSheets(ask, roofs, { ...stood, ...own }, { seen, left }, words);
  });
}
