import type { WalkwayBuild, WalkwayRule } from '../format/steel-facts';
import type { GroundPoint } from './ground';
import type { SteelWalk } from './steel-ground';
import { walkFallAt } from './steel-walks-rules';
import {
  alongOf,
  lengthOf,
  moved,
  nearestOn,
  rightOf,
  sidesOf,
  type WalkRoof,
  type WalkSite,
} from './steel-walks-site';

/**
 * Each edge of a walkway as the engineer's list names it (plan §7.6): the fall a person
 * would take there, to the roof or to the ground, how far the roof's edge stands, and the wall there.
 * The same fall the checker reads (`walkFallAt`); it judges nothing.
 */

export type WalkEdgeSide = 'left' | 'right' | 'start' | 'end';

export interface WalkEdgeFall {
  readonly side: WalkEdgeSide;
  readonly fallM: number;
  readonly toGround: boolean;
  /** How far the nearest roof edge stands from it. */
  readonly edgeM: number;
  /** The wall along that edge over the floor; 0 where it is open. */
  readonly wallM: number;
}

const SAMPLE_M = 0.5;
/** A fall this small is no fall: a walkway on the floor. */
const NO_FALL_M = 0.05;

/** The nearest side of the roof to a point: how far, and the wall standing along it. */
function nearestEdge(roof: WalkRoof, at: GroundPoint) {
  let best = { edgeM: Number.POSITIVE_INFINITY, wallM: 0 };
  sidesOf(roof.ring).forEach(([a, b], side) => {
    const off = nearestOn([a, b], at).off;
    if (off < best.edgeM) best = { edgeM: off, wallM: roof.walls[side] ?? 0 };
  });
  return best;
}

interface Facts {
  readonly site: WalkSite;
  readonly rule: WalkwayRule | null;
  readonly build: Pick<WalkwayBuild, 'edgeNearM'>;
}

/** The worst fall at a few points, and the roof's edge nearest it. */
function worstOf(
  side: WalkEdgeSide,
  points: readonly GroundPoint[],
  height: number,
  roof: WalkRoof,
  facts: Facts,
): WalkEdgeFall | null {
  let worst: WalkEdgeFall | null = null;
  for (const at of points) {
    const fall = walkFallAt(at, height, roof, facts.rule, facts.build);
    if (worst !== null && fall.fallM <= worst.fallM) continue;
    worst = { side, fallM: fall.fallM, toGround: fall.toGround, ...nearestEdge(roof, at) };
  }
  return worst !== null && worst.fallM >= NO_FALL_M ? worst : null;
}

/** The fall at each edge of a walkway, its sides along the line and its two ends; none on the floor. */
export function walkEdgesOf(walk: SteelWalk, facts: Facts): readonly WalkEdgeFall[] {
  const roof = facts.site.roofs.find((one) => one.id === walk.on);
  const first = walk.line[0];
  const last = walk.line[walk.line.length - 1];
  if (roof === undefined || first === undefined || last === undefined) return [];
  const height = walk.heightM?.metres ?? 0;
  const half = walk.widthM.metres / 2;
  const long = lengthOf(walk.line);
  const count = Math.max(1, Math.ceil(long / SAMPLE_M));
  const beside = (way: 1 | -1) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const { at, way: along } = alongOf(walk.line, (long * i) / count);
      return moved(at, rightOf(along), half * way);
    });
  const edges = [
    worstOf('left', beside(-1), height, roof, facts),
    worstOf('right', beside(1), height, roof, facts),
    ...(height > 0
      ? [
          worstOf('start', [first], height, roof, facts),
          worstOf('end', [last], height, roof, facts),
        ]
      : []),
  ];
  return edges.filter((edge): edge is WalkEdgeFall => edge !== null);
}
