import type { WalkwayBuild, WalkwayRule } from '../format/steel-facts';
import type { GroundPoint } from './ground';
import type { SteelWalk, WalkEdge } from './steel-ground';
import type { WalkId } from './steel-ids';
import { sideGuarded, type WalkCount } from './steel-walks-count';
import { walkFloorStands, walkRoofFragile } from './steel-walks-kinds';
import { walkFallAt, walkRailAsked } from './steel-walks-rules';
import {
  alongOf,
  lengthOf,
  moved,
  nearestOn,
  offRing,
  rightOf,
  samplesOf,
  sidesOf,
  WALK_MEETS_M,
  type WalkRoof,
  type WalkSite,
  walkRunsInto,
} from './steel-walks-site';
import { walkEndOf, walkStairsEndOf, walkStairsOff, walkUpComes } from './steel-walks-up';

/**
 * The checker's walkway faults: a raised walkway under the glass or with less head room
 * than the market's, one that runs into a lightning rod, a stringer past its span, an edge with no rail where the rule asks one, a walkway over
 * a fragile sheet that is not a staging, one with no way up, stairs that end off the roof or run into
 * something, an inspection walkway with no frame over it, loose pads in the windy strip. Each stands
 * beside the walkway; none stops a person. It never judges strength.
 */

export type WalkSide = 'left' | 'right' | 'start' | 'end';

export type WalkFault =
  | { readonly kind: 'under_glass'; readonly walk: WalkId; readonly row: number }
  /** It runs into a lightning rod, by its number; `null`: the design's only one. */
  | { readonly kind: 'rod_in'; readonly walk: WalkId; readonly rod: number | null }
  | {
      readonly kind: 'head_room';
      readonly walk: WalkId;
      readonly headM: number;
      readonly leastM: number;
    }
  | { readonly kind: 'span'; readonly walk: WalkId; readonly spanM: number; readonly mostM: number }
  /** An edge where the rule asks a rail and none stands: the fall, and whether it is to the ground. */
  | {
      readonly kind: 'no_rail';
      readonly walk: WalkId;
      readonly side: WalkSide;
      readonly fallM: number;
      readonly toGround: boolean;
      readonly fromM: number | null;
      readonly source: string;
    }
  /** The market names no walkway rule: nothing is assumed. */
  | { readonly kind: 'no_rule'; readonly walk: WalkId; readonly fallM: number }
  | { readonly kind: 'fragile'; readonly walk: WalkId }
  | { readonly kind: 'no_way_up'; readonly walk: WalkId }
  /** Its stairs end past the roof or in its wall, or run into something; and whether its other end has room. */
  | {
      readonly kind: 'stairs_off';
      readonly walk: WalkId;
      readonly outside: boolean;
      readonly otherEnd: boolean;
    }
  /** An inspection walkway with no row over it to hang from. */
  | { readonly kind: 'nothing_over'; readonly walk: WalkId }
  | { readonly kind: 'loose_in_strip'; readonly walk: WalkId };

/** A fault a person puts right; a market with no rule leaves nothing to. */
export type WalkToRight = Exclude<WalkFault, { readonly kind: 'no_rule' }>;
export const walkToRight = (fault: WalkFault): fault is WalkToRight => fault.kind !== 'no_rule';

export interface WalkFaultFacts {
  readonly site: WalkSite;
  readonly rule: WalkwayRule | null;
  readonly build: WalkwayBuild;
  readonly headRoomM: number;
  /** A person's room round a tank or a hatch. */
  readonly clearM: number;
}

/** A fall under this asks nothing of any rule. */
const NO_FALL_M = 0.5;
const SAMPLE_M = 0.5;

/** The highest fall beside one side of a walkway, and the nearest open edge there. */
function sideFall(walk: SteelWalk, side: 1 | -1, facts: WalkFaultFacts) {
  const roof = facts.site.roofs.find((one) => one.id === walk.on);
  if (roof === undefined) return null;
  const height = walk.heightM?.metres ?? 0;
  const half = walk.widthM.metres / 2;
  const long = lengthOf(walk.line);
  const count = Math.max(1, Math.ceil(long / SAMPLE_M));
  let worst = { fallM: 0, toGround: false, edgeM: null as number | null };
  for (let i = 0; i <= count; i++) {
    const { at, way } = alongOf(walk.line, (long * i) / count);
    const fall = walkFallAt(
      moved(at, rightOf(way), half * side),
      height,
      roof,
      facts.rule,
      facts.build,
    );
    if (fall.fallM > worst.fallM) worst = fall;
  }
  return worst;
}

/** An end's fall: the walkway's own height, where nothing meets it there. */
function endFall(walk: SteelWalk, at: GroundPoint, facts: WalkFaultFacts) {
  const roof = facts.site.roofs.find((one) => one.id === walk.on);
  if (roof === undefined) return null;
  return walkFallAt(at, walk.heightM?.metres ?? 0, roof, facts.rule, facts.build);
}

/** The walkways that reach a way up, along their joins and where their lines meet. */
function reachingUp(walks: readonly SteelWalk[], site: WalkSite): ReadonlySet<WalkId> {
  const standing = new Set(
    site.roofs.filter((roof) => walkFloorStands(roof)).map((roof) => roof.id),
  );
  const reached = new Set<WalkId>(
    walks
      .filter(
        (walk) =>
          walkUpComes(walk, site) ||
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

function edgeFaults(
  walk: SteelWalk,
  walks: readonly SteelWalk[],
  facts: WalkFaultFacts,
): WalkFault[] {
  const out: WalkFault[] = [];
  const guarded = (side: 1 | -1) =>
    sideGuarded(walk, side, facts.site.guards) || walk.wires !== undefined;
  const check = (
    side: WalkSide,
    edge: WalkEdge,
    fall: ReturnType<typeof sideFall>,
    free: boolean,
  ) => {
    if (fall === null || edge === 'rail' || free) return;
    const ask = walkRailAsked(fall.fallM, fall.edgeM, facts.rule);
    if (ask.kind === 'no_rule' && fall.fallM >= NO_FALL_M) {
      if (!out.some((one) => one.kind === 'no_rule'))
        out.push({ kind: 'no_rule', walk: walk.id, fallM: fall.fallM });
      return;
    }
    if (ask.kind !== 'asked') return;
    out.push({
      kind: 'no_rail',
      walk: walk.id,
      side,
      fallM: fall.fallM,
      toGround: fall.toGround,
      fromM: ask.fromM,
      source: ask.source,
    });
  };
  check('right', walk.edges.right, sideFall(walk, 1, facts), guarded(1));
  check('left', walk.edges.left, sideFall(walk, -1, facts), guarded(-1));
  if (walk.heightM !== undefined && walk.heightM.metres > 0) {
    const first = walk.line[0] as GroundPoint;
    const last = walk.line[walk.line.length - 1] as GroundPoint;
    const up = walk.up === undefined ? null : walkEndOf(walk.line, walk.up.at).at;
    // An end that meets its way up or another walkway is open to it, not a fall.
    const met = (at: GroundPoint) =>
      at === up ||
      walks.some(
        (other) =>
          other.id !== walk.id &&
          other.on === walk.on &&
          nearestOn(other.line, at).off <= WALK_MEETS_M,
      );
    check('start', walk.edges.start, endFall(walk, first, facts), met(first));
    check('end', walk.edges.end, endFall(walk, last, facts), met(last));
  }
  return out;
}

/** A raised walkway under the glass, an inspection walkway with too little head room under the panels. */
function headFaults(walk: SteelWalk, roof: WalkRoof, facts: WalkFaultFacts): WalkFault[] {
  if (walk.kind !== 'raised' && walk.kind !== 'under') return [];
  const half = walk.widthM.metres / 2;
  const points = samplesOf(walk.line, SAMPLE_M);
  const height = walk.heightM?.metres ?? 0;
  const over = facts.site.rows.filter(
    (row) => row.on === roof.id && points.some((at) => offRing(at, row.ring) < half),
  );
  if (walk.kind === 'raised') {
    return over
      .filter((row) => row.lowM - height < facts.headRoomM)
      .map((row) => ({ kind: 'under_glass', walk: walk.id, row: row.number }));
  }
  if (over.length === 0) return [{ kind: 'nothing_over', walk: walk.id }];
  const least = Math.min(...over.map((row) => row.lowM - height));
  return least < facts.headRoomM
    ? [{ kind: 'head_room', walk: walk.id, headM: least, leastM: facts.headRoomM }]
    : [];
}

/** The lightning rods a walkway runs into. */
const rodFaults = (walk: SteelWalk, site: WalkSite): WalkFault[] =>
  site.things.flatMap(({ on, ring, rod }) =>
    rod !== undefined && on === walk.on && walkRunsInto(walk, ring)
      ? [{ kind: 'rod_in', walk: walk.id, rod }]
      : [],
  );

/** Within the fragile keep of a fragile sheet or a skylight, and not a staging or hook bolts round the purlins. */
function fragileNear(walk: SteelWalk, roof: WalkRoof, keepM: number): boolean {
  if (walk.kind === 'staging' || walk.kind === 'hook') return false;
  if (walkRoofFragile(roof)) return true;
  const half = walk.widthM.metres / 2;
  const points = samplesOf(walk.line, SAMPLE_M);
  return roof.fragile.some((ring) => points.some((at) => offRing(at, ring) < half + keepM));
}

/** Loose pads in the windy strip along a cover's edges: only the cover maker's welded, taped or bonded pads stand there. */
function looseInStrip(walk: SteelWalk, roof: WalkRoof): boolean {
  if (walk.kind !== 'pads' || walk.fix !== 'loose' || roof.stripM <= 0) return false;
  const half = walk.widthM.metres / 2;
  return samplesOf(walk.line, SAMPLE_M).some((at) =>
    sidesOf(roof.ring).some(([a, b]) => nearestOn([a, b], at).off < roof.stripM + half),
  );
}

/** A raised walkway's stairs that do not come down clear on the roof. */
function stairsFaults(
  walk: SteelWalk,
  walks: readonly SteelWalk[],
  facts: WalkFaultFacts,
): WalkFault[] {
  if (walk.up?.kind !== 'stairs' || walk.heightM === undefined) return [];
  const { rule, build, ...read } = facts;
  const others = walks.filter((other) => other.id !== walk.id);
  const given = { ...read, walkway: { rule, build }, walks: others };
  const off = walkStairsOff(walk, walk.up.at, given);
  if (off === null) return [];
  const otherEnd = walkStairsEndOf(walk, walk.up.at, given) !== null;
  return [{ kind: 'stairs_off', walk: walk.id, outside: off === 'outside', otherEnd }];
}

/** Every fault of the design's walkways, each beside its walkway. */
export function walkFaultsOf(
  walks: readonly SteelWalk[],
  counts: ReadonlyMap<WalkId, WalkCount>,
  facts: WalkFaultFacts,
): readonly WalkFault[] {
  const { site, build } = facts;
  const up = reachingUp(walks, site);
  return walks.flatMap((walk): WalkFault[] => {
    const roof = site.roofs.find((one) => one.id === walk.on);
    if (roof === undefined) return [];
    const spanM = counts.get(walk.id)?.spanM ?? 0;
    const flags: WalkFault[] = [
      ...(fragileNear(walk, roof, build.fragileKeepM)
        ? [{ kind: 'fragile', walk: walk.id } as const]
        : []),
      ...edgeFaults(walk, walks, facts),
      ...headFaults(walk, roof, facts),
      ...rodFaults(walk, site),
      ...(up.has(walk.id) ? [] : [{ kind: 'no_way_up', walk: walk.id } as const]),
      ...stairsFaults(walk, walks, facts),
      ...(spanM > build.stringerSpanM
        ? [{ kind: 'span', walk: walk.id, spanM, mostM: build.stringerSpanM } as const]
        : []),
      ...(looseInStrip(walk, roof) ? [{ kind: 'loose_in_strip', walk: walk.id } as const] : []),
    ];
    return flags;
  });
}
