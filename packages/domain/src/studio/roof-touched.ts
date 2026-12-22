import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { ABOVE_M, type Met, metAll, nearestSide } from './roof-hit';
import type { RoofScene, SightAt } from './roof-scene';
import { type Sight, sightEnds } from './roof-sight';

/** What a finger touched: a wall of a roof, its top, or the ground. */
export interface Touched {
  /** The roof's place in the design; `null` for the ground. */
  readonly roof: number | null;
  readonly wall: boolean;
  readonly at: GroundPoint;
  readonly upM: number;
}

/** A wall met this near its roof's outline is that roof's own; the back of its low wall stands farther in. */
const OUTLINE_M = 0.05;

/** The surface under a finger, the nearest to the camera; `null` where the sight meets no ground. */
export function touchedBy(document: StudioDocument, scene: RoofScene, at: SightAt): Touched | null {
  const ends = sightEnds(at, Math.max(0, ...scene.levels.map((level) => level.topM)) + ABOVE_M);
  const [from, to] = ends === null ? [null, null] : [at(ends.near), at(ends.far)];
  if (ends === null || from === null || to === null) return null;
  const sight: Sight = { from: { ...from, up: ends.near }, to: { ...to, up: ends.far } };
  const near = metAll(document, scene, sight).reduce<Met | null>(
    (best, met) =>
      best === null || Math.abs(met.up - ends.near) < Math.abs(best.up - ends.near) ? met : best,
    null,
  );
  if (near === null) {
    const ground = at(0);
    return ground === null ? null : { roof: null, wall: false, at: ground, upM: 0 };
  }
  const { roof, up: upM, hit } = near;
  const wall =
    hit.kind === 'side' && !near.inHole && nearestSide(document, roof, near.at).far < OUTLINE_M;
  return { roof, wall, at: near.at, upM };
}
