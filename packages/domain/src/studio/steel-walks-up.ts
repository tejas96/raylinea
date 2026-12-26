import type { SteelMarketFacts } from '../format/steel-facts';
import type { GroundPoint } from './ground';
import { distanceToSegment, pointInside, segmentsCross } from './roof-shape';
import type { SteelWalk } from './steel-ground';
import type { WalkId } from './steel-ids';
import { type LaneRoom, lineOnRoof } from './steel-walks-clear';
import { walkFloorStands } from './steel-walks-kinds';
import { stretchClear } from './steel-walks-lanes';
import { walkGuardOf } from './steel-walks-rules';
import {
  apart,
  minus,
  moved,
  nearestOn,
  sidesOf,
  stretchesApart,
  unit,
  WALK_MEETS_M,
  type WalkRoof,
  type WalkSite,
  type Way,
} from './steel-walks-site';

/**
 * A walkway's way up: the end it stands at, the stairs that run out from it and down to the roof, and
 * what it takes — a guard on a tall ladder alone, a gate onto a raised walkway alone. The offers, a
 * person's choices, the checker and the 3D all read these.
 */

type Up = NonNullable<SteelWalk['up']>;

/** A walkway as its way up reads it. */
export type WalkLaid = Pick<SteelWalk, 'on' | 'line' | 'widthM' | 'heightM'>;

/** What a way up is worked out from: the roof, what stands on it and the other walkways there. */
export interface WalkUpFacts {
  readonly site: WalkSite;
  readonly walkway: Pick<SteelMarketFacts['walkway'], 'rule' | 'build'>;
  readonly headRoomM: number;
  /** A person's room round a tank or a hatch. */
  readonly clearM: number;
  /** The design's other walkways. */
  readonly walks: readonly WalkLaid[];
}

/** A step of the stairs up to a walkway: its rise, and its going. Ours, confirm. */
const RISE_M = 0.18;
const GOING_M = 0.25;

/** Stairs: how many steps, what each rises and runs, and how far they run out in all. */
export interface WalkStairs {
  readonly steps: number;
  readonly riseM: number;
  readonly goingM: number;
  readonly runM: number;
}

export function walkStairsOf(climbM: number): WalkStairs {
  const steps = Math.max(1, Math.round(climbM / RISE_M));
  return { steps, riseM: climbM / steps, goingM: GOING_M, runM: steps * GOING_M };
}

/** The end of a walkway nearer a point, its first where both are, and the way out past it there. */
export function walkEndOf(
  line: readonly GroundPoint[],
  near: GroundPoint,
): { readonly at: GroundPoint; readonly out: Way; readonly last: boolean } {
  const n = line.length - 1;
  const [first, second] = line as readonly [GroundPoint, GroundPoint];
  const [before, end] = line.slice(n - 1) as [GroundPoint, GroundPoint];
  return apart(end, near) < apart(first, near)
    ? { at: end, out: unit(minus(end, before)), last: true }
    : { at: first, out: unit(minus(first, second)), last: false };
}

/** Whether a raised walkway's stairs stand clear from the end nearer `near`: past the roof, or into something. */
function stairsStand(
  walk: WalkLaid,
  near: GroundPoint,
  facts: WalkUpFacts,
  room: LaneRoom,
): 'clear' | 'outside' | 'blocked' {
  const roof = facts.site.roofs.find((one) => one.id === walk.on);
  if (roof === undefined) return 'clear';
  const heightM = walk.heightM?.metres ?? 0;
  const { at, out } = walkEndOf(walk.line, near);
  const foot = moved(at, out, walkStairsOf(heightM).runM);
  if (!lineOnRoof([at, foot], roof, 0)) return 'outside';
  // A row with head room over the walkway is walked under: it keeps no stairs off.
  const rows = facts.site.rows.filter((row) => row.lowM - heightM < facts.headRoomM);
  const crossed = facts.walks.some(
    (other) =>
      other.on === walk.on &&
      other.heightM !== undefined &&
      other.line.slice(1).some((to, i) => {
        const from = other.line[i] as GroundPoint;
        return (
          segmentsCross(at, foot, from, to) ||
          stretchesApart(at, foot, from, to) < room.halfM + other.widthM.metres / 2
        );
      }),
  );
  return !crossed && stretchClear(at, foot, roof, { rows, things: facts.site.things }, room)
    ? 'clear'
    : 'blocked';
}

/** The end where a raised walkway's stairs have room: the one nearer `near`, else the other; else `null`. */
export function walkStairsEndOf(
  walk: WalkLaid,
  near: GroundPoint,
  facts: WalkUpFacts,
): GroundPoint | null {
  const room = {
    halfM: walk.widthM.metres / 2,
    clearM: facts.clearM,
    fragileM: facts.walkway.build.fragileKeepM,
  };
  const { at, last } = walkEndOf(walk.line, near);
  const other = walk.line[last ? 0 : walk.line.length - 1] as GroundPoint;
  return [at, other].find((end) => stairsStand(walk, end, facts, room) === 'clear') ?? null;
}

/** What a raised walkway's stairs run into as they stand: the edge of the roof, or something on it. */
export function walkStairsOff(walk: WalkLaid, at: GroundPoint, facts: WalkUpFacts) {
  const room = { halfM: walk.widthM.metres / 2, clearM: 0, fragileM: 0 };
  const stand = stairsStand(walk, at, facts, room);
  return stand === 'clear' ? null : stand;
}

/** A way up of a kind, with the guard a tall ladder takes and the gate onto a raised walkway. */
export function walkUpMade(
  kind: Up['kind'],
  at: GroundPoint,
  climb: { readonly climbM: number; readonly raised: boolean },
  { rule, build }: WalkUpFacts['walkway'],
): Up {
  return {
    kind,
    at,
    guard: kind === 'ladder' ? walkGuardOf(climb.climbM, rule, build) : 'none',
    gate: climb.raised && kind !== 'door',
  };
}

/** The way up the app gives a raised walkway: stairs where they have room, else a ladder at the end nearer `near`. */
export function walkUpFor(
  walk: WalkLaid,
  kind: 'stairs' | 'ladder',
  near: GroundPoint,
  facts: WalkUpFacts,
): Up {
  const climb = { climbM: walk.heightM?.metres ?? 0, raised: true };
  const stairs = kind === 'stairs' ? walkStairsEndOf(walk, near, facts) : null;
  return stairs === null
    ? walkUpMade('ladder', walkEndOf(walk.line, near).at, climb, facts.walkway)
    : walkUpMade('stairs', stairs, climb, facts.walkway);
}

/** A walkway's way up as it is counted and drawn: an older design may keep a cage on stairs, a gate on the floor. */
export const walkUpOf = (walk: Pick<SteelWalk, 'up' | 'heightM'>): Up | null =>
  walk.up === undefined
    ? null
    : {
        ...walk.up,
        guard: walk.up.kind === 'ladder' ? walk.up.guard : 'none',
        gate: walk.up.gate && walk.heightM !== undefined,
      };

/**
 * Whether stairs from the ground come up beside the roof to a walkway on its floor: the way out past that
 * end leaves the roof. Any others stand inside the building, where nothing is drawn.
 */
export function walkStairsBeside(
  line: readonly GroundPoint[],
  near: GroundPoint,
  ring: readonly GroundPoint[],
): boolean {
  const { at, out } = walkEndOf(line, near);
  return !pointInside(moved(at, out, WALK_MEETS_M), ring);
}

/**
 * Whether a walkway's own way up comes up to it. A roof door always does. A raised one's stairs or ladder
 * come down on its roof: only a floor a person may stand on leads to them. One on the floor is reached from
 * the ground: stairs stand beside the roof, a ladder at the roof's edge, else nowhere.
 */
export function walkUpComes(walk: WalkLaid & Pick<SteelWalk, 'up'>, roof: WalkRoof): boolean {
  const { up } = walk;
  if (up === undefined) return false;
  if (up.kind === 'door') return true;
  if (walk.heightM !== undefined) return walkFloorStands(roof);
  if (up.kind === 'stairs') return walkStairsBeside(walk.line, up.at, roof.ring);
  const { at } = walkEndOf(walk.line, up.at);
  const reachM = WALK_MEETS_M + walk.widthM.metres / 2;
  return sidesOf(roof.ring).some(([a, b]) => distanceToSegment(at, a, b) <= reachM);
}

/** A walkway on the floor whose own ladder or stairs from the ground come up inside the roof; `null`: none does. */
export function walkUpInside(
  walk: WalkLaid & Pick<SteelWalk, 'up'>,
  roof: WalkRoof,
): 'ladder' | 'stairs' | null {
  const { up } = walk;
  if (up === undefined || up.kind === 'door' || walk.heightM !== undefined) return null;
  return walkUpComes(walk, roof) ? null : up.kind;
}

/** The walkways that reach a way up, along their joins and where their lines meet. */
export function walksReachingUp(walks: readonly SteelWalk[], site: WalkSite): ReadonlySet<WalkId> {
  const standing = new Set(
    site.roofs.filter((roof) => walkFloorStands(roof)).map((roof) => roof.id),
  );
  const reached = new Set<WalkId>(
    walks
      .filter(
        (walk) =>
          site.roofs.some((roof) => roof.id === walk.on && walkUpComes(walk, roof)) ||
          (standing.has(walk.on) && walk.heightM === undefined) ||
          site.ups.some(
            (up) => up.on === walk.on && nearestOn(walk.line, up.at).off <= WALK_MEETS_M,
          ),
      )
      .map((walk) => walk.id),
  );
  const meet = (a: SteelWalk, b: SteelWalk) =>
    (a.joins ?? []).some((join) => join.walk === b.id) ||
    (b.joins ?? []).some((join) => join.walk === a.id) ||
    (a.on === b.on &&
      [a.line[0], a.line[a.line.length - 1]].some(
        (end) => end !== undefined && nearestOn(b.line, end).off <= WALK_MEETS_M,
      ));
  for (let grew = true; grew; ) {
    grew = false;
    for (const walk of walks) {
      if (reached.has(walk.id)) continue;
      if (
        walks.some((other) => reached.has(other.id) && (meet(walk, other) || meet(other, walk)))
      ) {
        reached.add(walk.id);
        grew = true;
      }
    }
  }
  return reached;
}
