import { MM_PER_M } from '../format/measurement';
import { CAST_FEET } from './steel-list-feet';
import { footAt, placeKeyOf, type SteelMade, spotCodeOf, spotFootKey } from './steel-maker';
import { CONCRETE_KG_M3 } from './steel-notes';

/**
 * The blocks and the caps under the legs, as weight on the roof: each under the leg it was cast for, and
 * one that joined its neighbours' shared by every leg on it.
 */

const PLATE = spotCodeOf('plate');
const CAST: ReadonlySet<number> = new Set([spotCodeOf('block'), spotCodeOf('cap')]);

/** A block's concrete, in m³, from its sides in mm. */
export const blockM3 = (mm: readonly number[]): number =>
  ((mm[0] ?? 0) * (mm[1] ?? 0) * (mm[2] ?? 0)) / MM_PER_M ** 3;

/** The concrete of small part `i`, in m³, a joined block's as long as it is; `null`: it is no block and no cap. */
export function castM3At(made: SteelMade, i: number): number | null {
  const foot = made.feet[made.spots.key[i] as number];
  if (foot === undefined || !CAST.has(made.spots.kind[i] as number)) return null;
  const long = made.spots.long[i] as number;
  const [own, wide, high] = foot.sizeMm;
  return blockM3([long > 0 ? long * MM_PER_M : own, wide, high]);
}

/** A block seen from above: its middle, its way, half its sides, and the legs on it. */
interface Block {
  readonly spot: number;
  readonly kg: number;
  readonly at: readonly [number, number];
  readonly along: readonly [number, number];
  readonly half: readonly [number, number];
  readonly bars: number[];
}

function blockAt(made: SteelMade, i: number, m3: number): Block {
  const { at, along, long, key } = made.spots;
  const wide = (made.feet[key[i] as number]?.sizeMm[1] ?? 0) / MM_PER_M;
  return {
    ...{ spot: i, kg: m3 * CONCRETE_KG_M3 },
    at: [at[3 * i] as number, at[3 * i + 1] as number],
    along: [along[3 * i] as number, along[3 * i + 1] as number],
    half: [(long[i] as number) / 2, wide / 2],
    bars: [],
  };
}

/** How far a point is outside a block's sides; 0 on it. */
function outsideOf(block: Block, e: number, n: number): number {
  const [de, dn] = [e - block.at[0], n - block.at[1]];
  const [a, b] = block.along;
  const along = Math.max(0, Math.abs(de * a + dn * b) - block.half[0]);
  const across = Math.max(0, Math.abs(dn * a - de * b) - block.half[1]);
  return Math.hypot(along, across);
}

/** The cells of a grid, m: a leg whose block joined another's looks in its own and the eight round it. */
const CELL_M = 1;
const cellOf = (e: number, n: number, dx = 0, dy = 0) =>
  `${Math.floor(e / CELL_M) + dx}|${Math.floor(n / CELL_M) + dy}`;

/** The blocks by the cells their middle line runs through. */
function cellsOf(blocks: readonly Block[]): ReadonlyMap<string, readonly Block[]> {
  const cells = new Map<string, Block[]>();
  for (const block of blocks) {
    const steps = Math.max(1, Math.ceil(block.half[0] / CELL_M));
    const own = new Set<string>();
    for (let k = -steps; k <= steps; k++) {
      const by = (block.half[0] * k) / steps;
      own.add(cellOf(block.at[0] + block.along[0] * by, block.at[1] + block.along[1] * by));
    }
    for (const cell of own) cells.set(cell, [...(cells.get(cell) ?? []), block]);
  }
  return cells;
}

const ROUND = [-1, 0, 1];

/** The blocks by the place of the leg each was cast for, and the places of every leg on a cast foot. */
function castOf(made: SteelMade) {
  const blocks = new Map<string, Block>();
  const places = new Set<string>();
  for (let i = 0; i < made.spots.count; i++) {
    const m3 = castM3At(made, i);
    if (m3 !== null) blocks.set(placeKeyOf(made.spots, i), blockAt(made, i, m3));
    const foot = made.spots.kind[i] === PLATE && footAt(made, spotFootKey(made.spots, i));
    if (foot && CAST_FEET.includes(foot.kind)) places.add(placeKeyOf(made.spots, i));
  }
  return { blocks, places };
}

/** Of the blocks near a point, the one it lies on, or lies nearest. */
function blockNear(cells: ReadonlyMap<string, readonly Block[]>, e: number, n: number) {
  const near = ROUND.flatMap((dx) => ROUND.flatMap((dy) => cells.get(cellOf(e, n, dx, dy)) ?? []));
  return near.reduce<Block | null>(
    (best, one) => (best === null || outsideOf(one, e, n) < outsideOf(best, e, n) ? one : best),
    null,
  );
}

/** The block that a leg stands on, by its small part, and the leg's share of its kilos. */
interface BlockUnder {
  readonly spot: number;
  readonly kg: number;
}

/** The block under each leg, by its bar, its own or the one that its own joined; a leg on no block is left out. */
export function blocksUnder(
  made: SteelMade,
  legs: readonly number[],
): ReadonlyMap<number, BlockUnder> {
  const { blocks, places } = castOf(made);
  // A leg on a cast foot with no block of its own: its block joined a neighbour's.
  const joined: number[] = [];
  for (const bar of legs) {
    const place = placeKeyOf(made.bars, bar);
    const own = blocks.get(place);
    if (own !== undefined) own.bars.push(bar);
    else if (places.has(place)) joined.push(bar);
  }
  const cells = cellsOf(joined.length === 0 ? [] : [...blocks.values()]);
  const { from } = made.bars;
  for (const bar of joined)
    blockNear(cells, from[3 * bar] as number, from[3 * bar + 1] as number)?.bars.push(bar);
  return new Map(
    [...blocks.values()].flatMap(({ spot, kg, bars }) =>
      bars.map((bar) => [bar, { spot, kg: kg / bars.length }] as const),
    ),
  );
}
