import type { StudioDocument } from './document';
import type { DrawingMark, Spot } from './drawing-marks';
import type { TablePlaced } from './drawing-placed';
import { wordsPlaced } from './drawing-room';
import { ALONG, chainDrawn, type Length, leadersDrawn, lengthWays } from './drawing-sizes';
import {
  type Across,
  type Extent,
  extentOf,
  longOf,
  offSquare,
  type ViewPlace,
} from './drawing-view';

/**
 * The lengths round a plan: the whole of it, and along the line that crosses the most tables, each table and
 * each gap one after the other, from outside to outside.
 */

/** From the plan to the first line of lengths, and from there to the next. */
const FIRST = 7;
const NEXT = 8;
/** Two ends nearer than this are one. */
const SAME_M = 0.005;
/** A table turned by less than this stands square to the sheet. */
const SQUARE_DEG = 0.1;

type Side = 'left' | 'right' | 'under';

interface Crossed {
  readonly ends: readonly number[];
  readonly tables: number;
}

/** What a line across the plan meets: the edges of the roofs, and both sides of each table on it. */
function crossedAt(
  at: number,
  lie: { readonly along: 'up' | 'right'; readonly by: 'up' | 'right' },
  rings: readonly (readonly Across[])[],
  tables: readonly Extent[],
): Crossed {
  const ends: number[] = [];
  for (const ring of rings) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length] as Across;
      if (a[lie.by] > at === b[lie.by] > at) return;
      const share = (at - a[lie.by]) / (b[lie.by] - a[lie.by]);
      ends.push(a[lie.along] + share * (b[lie.along] - a[lie.along]));
    });
  }
  const met = tables.filter((table) => table[lie.by][0] < at && at < table[lie.by][1]);
  for (const table of met) ends.push(...table[lie.along]);
  const sorted = ends.sort((a, b) => a - b);
  return {
    ends: sorted.filter((end, i) => i === 0 || end - (sorted[i - 1] as number) > SAME_M),
    tables: met.length,
  };
}

/** The line that crosses the most tables among those of a half of the plan; `null` where none stands. */
function bestLine(
  half: (middle: number) => boolean,
  ...[lie, rings, tables]: [
    Parameters<typeof crossedAt>[1],
    Parameters<typeof crossedAt>[2],
    Parameters<typeof crossedAt>[3],
  ]
): Crossed | null {
  let best: Crossed | null = null;
  const seen = new Set<number>();
  for (const table of tables) {
    const middle = Math.round(((table[lie.by][0] + table[lie.by][1]) / 2) * 10) / 10;
    if (seen.has(middle) || !half(middle)) continue;
    seen.add(middle);
    const crossed = crossedAt(middle, lie, rings, tables);
    if (best === null || crossed.tables > best.tables) best = crossed;
  }
  return best;
}

/** The lines of lengths round a plan; `asideMm`: what already stands between the plan and those at its left. */
export function chainsDrawn(
  { roofs }: Pick<StudioDocument, 'roofs'>,
  shown: readonly number[],
  tables: readonly TablePlaced[],
  place: ViewPlace,
  length: (metres: number) => string,
  asideMm: number,
): readonly DrawingMark[] {
  const rings = shown.flatMap((i) => (roofs[i] ? [roofs[i].corners.map(place.across)] : []));
  const whole = extentOf(rings.flat());
  const long = longOf(rings);
  // Only what stands square to the sheet is measured along its sides.
  const square = tables
    .filter(({ row }) => Math.abs(offSquare(row.turnDeg - place.upDeg)) < SQUARE_DEG)
    .map(({ ring }) => extentOf(ring.map(place.across)));
  const [left] = place.spot({ right: whole.right[0], up: whole.up[0] });
  const [right, low] = place.spot({ right: whole.right[1], up: whole.up[0] });
  const sides = {
    left: { from: left - asideMm, out: -1 },
    right: { from: right, out: 1 },
    under: { from: low, out: 1 },
  } as const;
  const placeOn = (side: Side, off: number) => {
    const { from, out } = sides[side];
    return (end: number, mm = off): Spot =>
      side === 'under'
        ? [place.spot({ right: end, up: 0 })[0], from + mm * out]
        : [from + mm * out, place.spot({ right: 0, up: end })[1]];
  };
  const chain = (side: Side, crossed: Crossed | null): readonly DrawingMark[] | null => {
    if (crossed === null || crossed.ends.length < 3) return null;
    const { ends } = crossed;
    const at = placeOn(side, FIRST);
    const drawn = chainDrawn(
      ends.slice(1).map((to, i): Length => {
        const before = ends[i] as number;
        return { from: at(before), to: at(to), says: length(to - before) };
      }),
    );
    if (drawn === null) return null;
    const outer = [ends[0] as number, ends.at(-1) as number];
    return [leadersDrawn(outer.map((end) => [at(end, 1), at(end)])), ...drawn];
  };
  /** The whole length outside the others, its number clear of theirs. */
  const wholeOf = (
    side: Side,
    [from, to]: readonly [number, number],
    says: number,
    inside: readonly DrawingMark[] | null,
  ): readonly DrawingMark[] => {
    const at = placeOn(side, inside === null ? FIRST : FIRST + NEXT);
    const room = wordsPlaced();
    room.keep(inside ?? []);
    const ways = lengthWays({ from: at(from), to: at(to), says: length(says) }, ALONG);
    return [
      leadersDrawn([from, to].map((end) => [at(end, 1), at(end)])),
      ...(ways.find((way) => room.take(way)) ?? ways[0] ?? []),
    ];
  };
  const upright = { along: 'up', by: 'right' } as const;
  const level = { along: 'right', by: 'up' } as const;
  const middle = {
    right: (whole.right[0] + whole.right[1]) / 2,
    up: (whole.up[0] + whole.up[1]) / 2,
  };
  const atLeft = chain(
    'left',
    bestLine((at) => at <= middle.right, upright, rings, square),
  );
  const atRight = chain(
    'right',
    bestLine((at) => at > middle.right, upright, rings, square),
  );
  const under = chain(
    'under',
    bestLine((at) => at <= middle.up, level, rings, square) ??
      bestLine(() => true, level, rings, square),
  );
  return [
    ...(atLeft ?? []),
    ...wholeOf('left', whole.up, long.up, atLeft),
    ...(atRight ?? []),
    ...(under ?? []),
    ...wholeOf('under', whole.right, long.right, under),
  ];
}
