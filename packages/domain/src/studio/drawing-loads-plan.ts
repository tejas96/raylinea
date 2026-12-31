import type { FootLoaded, TableLoaded } from './drawing-loads-seen';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { boxDrawn, marksOf, roundDrawn, shapesDrawn, wordsAmid, wordsDrawn } from './drawing-pen';
import type { TablePlaced } from './drawing-placed';
import { linesNumbered, type PlanAsk, planDrawn, TAG, tableTag } from './drawing-plan';
import { behindWords, wordsPlaced } from './drawing-room';
import { ringOn, type ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { numbersSaid } from './numbers-said';

/** The plan of the weights: every table light, a square for each leg, and its kilos beside it. */

/** What the plan says: the kilos of each leg, of the heaviest leg of each table, or only the tables' numbers. */
export type LoadsShown = 'each' | 'heaviest' | 'tables';

/** More legs than this are too many numbers to read. */
const LEGS_MAX = 100;
const SIZES = [3.2, 2.8, 2.4] as const;
/** The side of a leg's square: as large as a common block, but always seen and never large on the paper. */
const SIDE = { least: 1.6, most: 4 };
const BLOCK_M = 0.4;
const OFF = 0.7;
/** A number keeps this far from the square of another leg. */
const FREE = 0.3;

const sideOf = (place: ViewPlace): number =>
  Math.min(SIDE.most, Math.max(SIDE.least, BLOCK_M * place.k));

/** The sign of a leg, `wider` on each side than it is drawn where it only keeps room. */
const footSign = ({ at, leg }: FootLoaded, place: ViewPlace, wider = 0): DrawingMark => {
  const [x, y] = place.put(at);
  const side = sideOf(place) + 2 * wider;
  const look = { ink: 'ink', fill: 'paper', wide: 0.3 } as const;
  return leg
    ? boxDrawn(look, { x: x - side / 2, y: y - side / 2, w: side, h: side })
    : roundDrawn(look, [x, y], SIDE.least / 2 + wider);
};

/** Where a leg's number may stand: under it, over it, or at one of its sides. */
function numberWays(foot: FootLoaded, place: ViewPlace, size: number): readonly DrawingMark[][] {
  const [x, y] = place.put(foot.at);
  const says = String(foot.kg);
  const out = sideOf(place) / 2 + OFF;
  const over = out + (size * 0.71) / 2;
  const look = { bold: true } as const;
  const beside = (at: Spot, from: 'start' | 'end') =>
    wordsDrawn(says, [at[0], at[1] + (size * 0.71) / 2], size, { ...look, from });
  return [
    [wordsAmid(says, [x, y + over], size, look)],
    [wordsAmid(says, [x, y - over], size, look)],
    [beside([x + out, y], 'start')],
    [beside([x - out, y], 'end')],
  ];
}

/** The numbers of some legs, none on another; `null` where one has no place. */
function numbered(
  feet: readonly FootLoaded[],
  tags: readonly DrawingMark[],
  place: ViewPlace,
): readonly DrawingMark[] | null {
  for (const size of SIZES) {
    const taken = wordsPlaced();
    taken.keep(feet.map((foot) => footSign(foot, place, FREE)));
    taken.keep(tags);
    const marks = feet.map((foot) => numberWays(foot, place, size).find((way) => taken.take(way)));
    if (marks.every((way) => way !== undefined))
      return marks.flatMap((way = []) => [...behindWords(way), ...way]);
  }
  return null;
}

/** The heaviest leg of each table. */
function heaviestOf(feet: readonly FootLoaded[]): readonly FootLoaded[] {
  const most = new Map<number, FootLoaded>();
  for (const foot of feet) {
    const had = most.get(foot.table);
    if (had === undefined || foot.kg > had.kg) most.set(foot.table, foot);
  }
  return [...most.values()];
}

/** Where the number of a table may stand: in its middle, else along it, clear of its legs. */
const ALONG = [0, 0.12, -0.12, 0.2, -0.2, 0.25, -0.25, 0.37, -0.37];
const TAGS = [TAG, 2.7, 2.3, 1.9] as const;

/** The number of each table in letters no larger than `most`, and how many of them stand on a leg. */
function tagsIn(
  tables: readonly TablePlaced[],
  signs: readonly DrawingMark[],
  [place, most]: readonly [ViewPlace, number],
) {
  const taken = wordsPlaced();
  taken.keep(signs);
  let onLeg = 0;
  const tags = tables.map((table) => {
    const ways = ALONG.flatMap((along) => {
      const way = tableTag(table, place, along, most);
      return way === null ? [] : [way];
    });
    const free = ways.find((way) => taken.take(way));
    if (free === undefined) onLeg += 1;
    return free ?? ways[0] ?? null;
  });
  return { tags, onLeg };
}

/** The number of each table that has room for it, once and off the legs where it can; `all`: each has. */
export function tagsOf(
  tables: readonly TablePlaced[],
  signs: readonly DrawingMark[],
  place: ViewPlace,
): { readonly tags: readonly DrawingMark[]; readonly all: boolean } {
  const once = [...new Map(tables.map((table) => [table.number, table])).values()];
  let best = tagsIn(once, signs, [place, TAG]);
  for (const most of TAGS.slice(1)) {
    if (best.onLeg === 0) break;
    const smaller = tagsIn(once, signs, [place, most]);
    if (smaller.onLeg < best.onLeg) best = smaller;
  }
  return {
    tags: best.tags.flatMap((tag) => tag ?? []),
    all: best.tags.every((tag) => tag !== null),
  };
}

/** So many letters of the tables' numbers are read in one line. */
const SAID_MAX = 36;

/** The numbers of some tables, and of a long list the first ones and how many more. */
export function tablesSaid(numbers: readonly number[], words: DrawingWords): string {
  const all = numbersSaid(numbers);
  if (all.length <= SAID_MAX) return all;
  const names = all.slice(0, all.lastIndexOf(', ', SAID_MAX));
  const named = numbers.filter((number) => number <= Number(names.match(/\d+$/)?.[0]));
  return words.andMore(names, new Set(numbers).size - new Set(named).size);
}

export interface LoadsPlan {
  readonly shows: LoadsShown;
  readonly marks: readonly SheetMark[];
}

/** The plan of some roofs with as much of the kilos as can be read. */
export function loadsPlan(
  ask: PlanAsk,
  roofs: readonly number[],
  {
    feet,
    tables,
  }: { readonly feet: readonly FootLoaded[]; readonly tables: readonly TableLoaded[] },
  place: ViewPlace,
): LoadsPlan {
  const numbers = new Set(tables.map(({ number }) => number));
  const placed = ask.tables.filter(({ number }) => numbers.has(number));
  const under = [
    ...planDrawn({ ...ask, tables: [] }, roofs, place),
    ...marksOf('panel', [
      shapesDrawn(
        { ink: 'thin', fill: 'glass', wide: 0.2 },
        placed.map(({ ring }) => ringOn(place, ring)),
      ),
    ]),
  ];
  const ways = [
    ...(feet.length <= LEGS_MAX ? ([['each', feet]] as const) : []),
    ['heaviest', heaviestOf(feet)],
  ] as const;
  for (const [shows, some] of ways) {
    const signs = some.map((foot) => footSign(foot, place));
    const { tags, all } = tagsOf(placed, signs, place);
    if (!all) break;
    const says = numbered(some, tags, place);
    if (says !== null)
      return {
        shows,
        marks: [...under, ...marksOf('leg', signs), ...marksOf('number', [...tags, ...says])],
      };
  }
  const left = Math.min(
    ...roofs.flatMap((i) => ringOn(place, ask.document.roofs[i]?.corners ?? []).map(([x]) => x)),
  );
  return {
    shows: 'tables',
    marks: [...under, ...marksOf('number', linesNumbered(placed, place, left - 1.5).marks)],
  };
}
