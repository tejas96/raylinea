import { legEndCode } from './steel-leg-code';
import { pointOf, type SteelRowMade, type V3 } from './steel-maker';
import { barCodeOf, type PlaceLists, placeKeyOf, spotCodeOf } from './steel-maker-kinds';

/** The maker's lists as the legs are read off them: the answer's own, or as a picture holds them. */
interface Made {
  readonly bars: PlaceLists & Record<'kind' | 'from' | 'to', ArrayLike<number>>;
  readonly spots: PlaceLists & Record<'kind' | 'at', ArrayLike<number>>;
}
type RowMade = Pick<SteelRowMade, 'bars' | 'spots'>;

/**
 * The legs of a table as the sizes on the steel read them: each with its side, the floor
 * under it and the block it stands on, and the line of legs along its front. A tent's two sides share
 * their lines' numbers and ends, so a leg is its line, its end and its side, read here alone.
 */

const LEG = barCodeOf('leg');
const BLOCK = spotCodeOf('block');
const PLATE = spotCodeOf('plate');
const FRONT = legEndCode('front');

/** A leg as the marks read it: its bar, its line, end and side of a tent, its floor, base and top. */
export interface MarkedLeg {
  readonly bar: number;
  readonly line: number;
  readonly end: number;
  readonly side: number;
  readonly floor: V3;
  readonly base: V3;
  readonly top: V3;
}

/** The floor under each leg: its block's place, else its plate's, by its place (`placeKeyOf`). */
function floorsOf(made: Made, row: RowMade): Map<string, V3> {
  const floors = new Map<string, V3>();
  const { spots } = made;
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const kind = spots.kind[i];
    if (kind !== BLOCK && kind !== PLATE) continue;
    const key = placeKeyOf(spots, i);
    if (kind === BLOCK || !floors.has(key)) floors.set(key, pointOf(spots.at, i));
  }
  return floors;
}

/** The legs of a table, each with the floor under it. */
export function legsOf(made: Made, row: RowMade): MarkedLeg[] {
  const floors = floorsOf(made, row);
  const legs: MarkedLeg[] = [];
  const { bars } = made;
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (bars.kind[i] !== LEG) continue;
    const base = pointOf(bars.from, i);
    legs.push({
      bar: i,
      line: bars.line[i] as number,
      end: bars.end[i] as number,
      side: bars.tentSide[i] as number,
      base,
      top: pointOf(bars.to, i),
      floor: floors.get(placeKeyOf(bars, i)) ?? base,
    });
  }
  return legs;
}

/**
 * The legs along one side's front, by line: else the end most of its legs stand at. Side 0 measures
 * the row: its lines are the table's, and a tent's side 1 stands on the same ones.
 */
export function frontOf(legs: readonly MarkedLeg[], side = 0): MarkedLeg[] {
  const byEnd = new Map<number, MarkedLeg[]>();
  for (const leg of legs)
    if (leg.side === side) byEnd.set(leg.end, [...(byEnd.get(leg.end) ?? []), leg]);
  const most = [...byEnd.values()].sort((a, b) => b.length - a.length)[0] ?? [];
  return [...(byEnd.get(FRONT) ?? most)].sort((a, b) => a.line - b.line);
}

/** The block a leg stands on, by its place; `null` for a leg on a plate alone. */
export function blockOf(made: Made, row: RowMade, leg: MarkedLeg): number | null {
  const place = placeKeyOf(made.bars, leg.bar);
  for (let i = row.spots[0]; i < row.spots[1]; i++)
    if (made.spots.kind[i] === BLOCK && placeKeyOf(made.spots, i) === place) return i;
  return null;
}
