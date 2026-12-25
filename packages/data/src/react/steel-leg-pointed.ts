import type { GroundPoint } from '@raylinea/domain';
import {
  cross3,
  dot3,
  flat3,
  minus3,
  plus3,
  type SteelMade,
  times3,
  type V3,
} from '@raylinea/domain/studio-kernel';
import { rafterReach, type TableAxis, tableAxisOf } from './steel-leg-of';

/**
 * The table a finger points at while legs are placed: the one whose panels it is on, as the person sees
 * them, or whose floor it is on; else the nearest one within a finger's reach.
 */

/** A finger this far past a table still points at it. */
const POINT_REACH_M = 1;
/** Two tables this alike in distance are both under the finger: the one nearer the eye has it. */
const SAME_OFF_M = 0.01;

/** Where the finger's line of sight meets a level this high; `null` where it does not. */
export type Sight = (heightM: number) => GroundPoint | null;

/** A place the finger meets a table at: how far along it, how far past its edges, and how high. */
interface Pointed {
  readonly axis: TableAxis;
  readonly at: number;
  readonly off: number;
  readonly heightM: number;
}

/** How far a place lies outside a stretch. */
export const pastOf = ([from, to]: readonly [number, number], at: number): number =>
  Math.max(0, from - at, at - to);

/** How far past a table a place lies: past the end of its nearest run, and past its front or back. */
const offOf = (axis: TableAxis, at: number, across: number): number =>
  Math.hypot(Math.min(...axis.runs.map((run) => pastOf(run, at))), across);

/** Where a line of sight meets a sloping plane: it runs straight, so two levels give all of it. */
function meetOf(sight: Sight, on: V3, normal: V3): V3 | null {
  const [low, high] = [sight(on[2]), sight(on[2] + 1)];
  if (low === null || high === null) return null;
  const from: V3 = [low.east, low.north, on[2]];
  const way: V3 = [high.east - low.east, high.north - low.north, 1];
  const closing = dot3(way, normal);
  if (Math.abs(closing) < 1e-6) return null;
  return plus3(from, times3(way, dot3(minus3(on, from), normal) / closing));
}

/** Where the finger meets each side of a table's top; a side with no leg to read has none. */
function onTop(made: SteelMade, axis: TableAxis, sight: Sight): Pointed[] {
  return axis.ups.flatMap((up, side) => {
    const leg = axis.legs.find((one) => one.side === side);
    const met = leg === undefined ? null : meetOf(sight, leg.top, cross3(axis.along, up));
    if (leg === undefined || met === null) return [];
    const upOf = (point: V3) => dot3(minus3(point, axis.origin), up);
    const tops = axis.legs.filter((one) => one.side === side).map((one) => upOf(one.top));
    const reach =
      rafterReach(made, axis.table, leg, upOf) ?? ([Math.min(...tops), Math.max(...tops)] as const);
    const at = dot3(minus3(met, axis.origin), axis.along);
    return [{ axis, at, off: offOf(axis, at, pastOf(reach, upOf(met))), heightM: met[2] }];
  });
}

/** Where the finger meets the floor of a table's front legs. */
function onFloor(axis: TableAxis, sight: Sight): Pointed[] {
  const heightM = axis.origin[2];
  const ground = sight(heightM);
  if (ground === null) return [];
  const move = minus3([ground.east, ground.north, heightM], axis.origin);
  const across = dot3(move, flat3([axis.up[0], axis.up[1], 0]));
  const at = dot3(move, axis.along);
  return [{ axis, at, off: offOf(axis, at, pastOf([0, axis.deep], across)), heightM }];
}

/** Nearer the finger first; of two under it, the higher one, which the eye meets first. */
const nearer = (a: Pointed, b: Pointed): number =>
  Math.abs(a.off - b.off) > SAME_OFF_M ? a.off - b.off : b.heightM - a.heightM;

/**
 * The table a finger points at, and where along it; `null` past every table. Only a table a hand's leg
 * lines place takes legs: a pergola's and a weights frame's posts stand on their own.
 */
export function tablePointedAt(made: SteelMade, sight: Sight): Pick<Pointed, 'axis' | 'at'> | null {
  let best: Pointed | null = null;
  for (let table = 0; table < made.rows.length; table++) {
    const axis = made.rows[table]?.handLines === true ? tableAxisOf(made, table) : null;
    if (axis === null) continue;
    for (const one of [...onTop(made, axis, sight), ...onFloor(axis, sight)])
      if (one.off <= POINT_REACH_M && (best === null || nearer(one, best) < 0)) best = one;
  }
  return best;
}
