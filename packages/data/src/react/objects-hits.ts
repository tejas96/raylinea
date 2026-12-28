import { type ObjectPick, objectPlanSize, type SightAt } from '@raylinea/domain';
import { turned } from './objects-screen-of';
import type { ObjectShown } from './objects-screen-view';

/**
 * Which thing a tap meets: the highest box a sight line meets first, a finger's reach
 * round each, so a small thing is easy to hit.
 */

/** A finger's reach round a thing, in metres, so a small thing is easy to hit. */
const REACH_M = 0.3;

/** Where a sight line meets a thing's box first, as its height; `null` when it misses. */
function hitHeight(thing: ObjectShown, sight: SightAt): number | null {
  // A pole is met at its base: its depth is its wires' span.
  const plan = objectPlanSize(thing);
  const halfW = plan.width / 2 + REACH_M;
  const halfD = plan.depth / 2 + REACH_M;
  for (let k = 8; k >= 0; k -= 1) {
    const up = thing.footM + (thing.height * k) / 8;
    const p = sight(up);
    if (p === null) continue;
    const local = turned(p.east - thing.at.east, p.north - thing.at.north, -thing.turnDeg);
    if (Math.abs(local.east) <= halfW && Math.abs(local.north) <= halfD) return up;
  }
  return null;
}

/** The thing a sight line meets first, and how high it meets it. */
export function objectMet(
  shown: readonly ObjectShown[],
  sight: SightAt,
): { readonly pick: ObjectPick; readonly up: number } | null {
  let best: { pick: ObjectPick; up: number } | null = null;
  for (const thing of shown) {
    if (thing.id === 'ghost') continue;
    const up = hitHeight(thing, sight);
    if (up === null || (best !== null && up <= best.up)) continue;
    const pick: ObjectPick = thing.id.startsWith('found:')
      ? { kind: 'found', key: thing.id.slice('found:'.length) }
      : { kind: 'placed', id: thing.id };
    best = { pick, up };
  }
  return best;
}

export const hitOf = (shown: readonly ObjectShown[], sight: SightAt): ObjectPick | null =>
  objectMet(shown, sight)?.pick ?? null;
