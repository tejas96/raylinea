import { placesIn, type SteelBars, type SteelMade, type SteelSpots } from './steel-maker';

/** Some parts of a made steel, as a steel of their own: one step of how it is built, or one table alone. */

/** Whether the part at a place in its list stays. */
type Kept = (place: number) => boolean;

/** The places in a list that a test keeps, in order, with each table's new range. */
function keptIn(ranges: readonly (readonly [number, number])[], kept: Kept) {
  const at: number[] = [];
  const rows = ranges.map((range): readonly [number, number] => {
    const start = at.length;
    for (const place of placesIn(range)) if (kept(place)) at.push(place);
    return [start, at.length];
  });
  return { at, rows };
}

type List = Exclude<keyof SteelBars | keyof SteelSpots, 'count'>;
type Numbers = SteelBars[Exclude<keyof SteelBars, 'count'>] | SteelSpots['side'];

/** How many numbers a place has in each list: a point or a way has three. */
const NUMBERS = {
  ...{ from: 3, to: 3, up: 3, at: 3, along: 3 },
  ...{ kind: 1, size: 1, key: 1, bolt: 1, long: 1, side: 1 },
  ...{ row: 1, line: 1, end: 1, tentSide: 1 },
} as const satisfies Record<List, number>;

/** One list of numbers cut to the places kept, `stride` numbers a place. */
function numbersKept(list: Numbers, at: readonly number[], stride: number): Numbers {
  const out = new (list.constructor as new (n: number) => Numbers)(at.length * stride);
  at.forEach((from, to) => {
    for (let k = 0; k < stride; k++) out[to * stride + k] = list[from * stride + k] as number;
  });
  return out;
}

/** Every list of the bars, or of the small parts, cut to the places kept. */
function listsKept<Lists extends SteelBars | SteelSpots>(
  lists: Lists,
  at: readonly number[],
): Lists {
  const { count: _, ...rest } = lists;
  const every = Object.entries(rest) as [List, Numbers][];
  const kept = every.map(([name, list]) => [name, numbersKept(list, at, NUMBERS[name])]);
  return { ...Object.fromEntries(kept), count: at.length } as Lists;
}

/** The parts of these tables that a test keeps; what their keys name stays whole. */
export function steelKept(
  made: SteelMade,
  bar: Kept = () => true,
  spot: Kept = () => true,
  rows: SteelMade['rows'] = made.rows,
): SteelMade {
  const bars = keptIn(
    rows.map((row) => row.bars),
    bar,
  );
  const spots = keptIn(
    rows.map((row) => row.spots),
    spot,
  );
  return {
    ...made,
    bars: listsKept(made.bars, bars.at),
    spots: listsKept(made.spots, spots.at),
    rows: rows.map((row, i) => ({
      ...row,
      bars: bars.rows[i] ?? [0, 0],
      spots: spots.rows[i] ?? [0, 0],
    })),
  };
}
