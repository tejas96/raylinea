import type { SteelSectionFact, WalkwayBuild } from '../format/steel-facts';
import { type GroundPoint, ringBox } from './ground';
import { inBox } from './objects-found-reads';
import type { SteelWalk } from './steel-ground';
import { GRATING_WALKS, type WalkKindName, type WalkMadeName } from './steel-walks-kinds';
import {
  alongOf,
  apart,
  lengthOf,
  moved,
  nearestOn,
  rightOf,
  samplesOf,
  type WalkGuard,
  type WalkLeg,
} from './steel-walks-site';
import { walkUpOf } from './steel-walks-up';

/**
 * What a walkway is built of, counted: metres, grating panels in their stock length,
 * stringers, brackets, posts, short rails and their screws, seam clamps, hook bolts, clips, roof steps,
 * rails and toe boards, gates, the ladder or stairs and the pieces that join its stretches; and its kilos,
 * shared by the legs that carry it on brackets.
 */

export interface WalkCount {
  readonly metres: number;
  readonly areaM2: number;
  readonly gratings: number;
  /** Lines of stringers under the grating, and whole bars of their section. */
  readonly stringerLines: number;
  readonly stringerBars: number;
  readonly brackets: number;
  readonly posts: number;
  readonly hangers: number;
  readonly shortRails: number;
  readonly screws: number;
  readonly clamps: number;
  readonly hookBolts: number;
  readonly clips: number;
  readonly steps: number;
  /** Rails and toe boards of its own; a side beside the Panels step's rail uses that one. */
  readonly railM: number;
  readonly railPosts: number;
  readonly toeM: number;
  readonly gates: number;
  readonly ladders: number;
  readonly stairs: number;
  readonly bridges: number;
  /** Grating, stringers and rails. */
  readonly kg: number;
  /** The legs that carry it on brackets, and the kilos on each; `null` with none. */
  readonly legs: number;
  readonly legKg: number | null;
  /** The longest stretch of stringer between two of its supports. */
  readonly spanM: number;
}

/** A walkway's own parts as Parts lists them, in the order a yard reads them. */
export const WALK_PART_NAMES = [
  'metres',
  'gratings',
  'stringerBars',
  'brackets',
  'posts',
  'hangers',
  'shortRails',
  'screws',
  'clamps',
  'hookBolts',
  'clips',
  'steps',
  'railM',
  'railPosts',
  'toeM',
  'gates',
  'ladders',
  'stairs',
  'bridges',
  'kg',
] as const satisfies readonly (keyof WalkCount)[];
export type WalkPartName = (typeof WALK_PART_NAMES)[number];

/** What a walkway's part is counted in: a length in metres, its weight in kilos; `null` by number. */
export type WalkPartUnit = 'm' | 'kg' | null;

/** Each walkway part's unit, every part named: a new count is never shown as a bare number by mistake. */
export const WALK_PART_UNITS: Readonly<Record<WalkPartName, WalkPartUnit>> = {
  metres: 'm',
  gratings: null,
  stringerBars: null,
  brackets: null,
  posts: null,
  hangers: null,
  shortRails: null,
  screws: null,
  clamps: null,
  hookBolts: null,
  clips: null,
  steps: null,
  railM: 'm',
  railPosts: null,
  toeM: 'm',
  gates: null,
  ladders: null,
  stairs: null,
  bridges: null,
  kg: 'kg',
};

export interface WalkCountFacts {
  readonly build: WalkwayBuild;
  readonly sections: readonly SteelSectionFact[];
  readonly barM: number;
  readonly screwsEach: number;
  /** The legs of the steel on the walkway's roof. */
  readonly legs: readonly WalkLeg[];
  /** The Panels step's rails on the walkway's roof. */
  readonly guards: readonly WalkGuard[];
}

/** A leg standing this far past a walkway's side, or nearer, carries a bracket under it. */
const BRACKET_REACH_M = 0.6;
/** A rail of the Panels step this near a side guards it. */
const GUARD_NEAR_M = 0.6;
/** A rail: a top bar and a middle one. */
const RAIL_BARS = 2;
/** A rail post's height, for its kilos. */
const POST_M = 1.1;

const kindOf = (walk: SteelWalk) => walk.kind as WalkKindName;
const kgM2Of = (walk: SteelWalk, build: WalkwayBuild): number =>
  typeof walk.made === 'object'
    ? walk.made.kgM2
    : (build.kgM2[walk.made as WalkMadeName] ?? build.kgM2.frp);

/** Whether a side of a walkway runs beside the Panels step's own rail: then it uses that one. */
export function sideGuarded(
  walk: Pick<SteelWalk, 'on' | 'line' | 'widthM'>,
  side: 1 | -1,
  guards: readonly WalkGuard[],
): boolean {
  const near = guards.filter((guard) => guard.on === walk.on && guard.kind === 'rail');
  if (near.length === 0) return false;
  const half = walk.widthM.metres / 2;
  const long = lengthOf(walk.line);
  return samplesOf(walk.line, Math.max(0.5, long / 8)).every((_, i, all) => {
    const { at, way } = alongOf(walk.line, (long * i) / Math.max(1, all.length - 1));
    const out = moved(at, rightOf(way), half * side);
    return near.some((guard) => nearestOn([guard.from, guard.to], out).off <= GUARD_NEAR_M);
  });
}

/**
 * The legs that carry a walkway on brackets, by their place in `legs`: each leg on its roof within
 * reach of its side. The first offer's fixing, the count, the kilos on each, a leg's foot and the 3D's
 * brackets all read this one choice.
 */
export function walkCarriersOf(
  walk: Pick<SteelWalk, 'on' | 'line' | 'widthM'>,
  legs: readonly WalkLeg[],
): number[] {
  const reach = walk.widthM.metres / 2 + BRACKET_REACH_M;
  const box = ringBox(walk.line, reach);
  return legs.flatMap((leg, i) =>
    leg.on === walk.on && inBox(leg.at, box) && nearestOn(walk.line, leg.at).off <= reach
      ? [i]
      : [],
  );
}

/** The places along the line where a leg carries it, metres along, the ends of the line among them. */
function supportsOf(walk: SteelWalk, legs: readonly WalkLeg[]): { m: number[]; legs: number } {
  const at = walkCarriersOf(walk, legs).map((i) => nearestOn(walk.line, (legs[i] as WalkLeg).at));
  return { m: at.map((near) => near.m).sort((a, b) => a - b), legs: at.length };
}

const longestGap = (stations: readonly number[], long: number): number => {
  const all = [0, ...stations, long];
  return all.slice(1).reduce((most, m, i) => Math.max(most, m - (all[i] as number)), 0);
};

/** What carries the grating: stringer lines and bars, brackets on the legs or its own posts, and the longest span. */
function carriedOf(walk: SteelWalk, facts: WalkCountFacts, metres: number) {
  const { build } = facts;
  const kind = kindOf(walk);
  const raised = kind === 'raised' || kind === 'under';
  const lines =
    raised || kind === 'staging' ? Math.ceil(walk.widthM.metres / build.gratingSpanM) + 1 : 0;
  const supports = kind === 'raised' && walk.fix === 'legs' ? supportsOf(walk, facts.legs) : null;
  const stations = Math.ceil(metres / build.stringerSpanM) + 1;
  const evenSpan = raised ? metres / Math.max(1, stations - 1) : 0;
  return {
    stringerLines: lines,
    stringerM: metres * lines,
    stringerBars: lines === 0 ? 0 : Math.ceil((metres * lines) / facts.barM),
    brackets: supports?.legs ?? 0,
    posts: raised && walk.fix !== 'legs' && walk.fix !== 'hangers' ? stations * 2 : 0,
    hangers: walk.fix === 'hangers' ? stations * 2 : 0,
    spanM: supports === null ? evenSpan : longestGap(supports.m, metres),
  };
}

/** Its own rails, their posts and its toe boards; a side beside the Panels step's rail uses that one. */
function railsOf(walk: SteelWalk, facts: WalkCountFacts, metres: number) {
  const width = walk.widthM.metres;
  const { left, right, start, end, toe } = walk.edges;
  const own = (side: 1 | -1, edge: string) =>
    edge === 'rail' && !sideGuarded(walk, side, facts.guards);
  const railed = (own(1, right) ? 1 : 0) + (own(-1, left) ? 1 : 0);
  const ends = (start === 'rail' ? 1 : 0) + (end === 'rail' ? 1 : 0);
  const railM = railed * metres + ends * width;
  const toeEnds = railM > 0 ? ends * width : 0;
  return {
    railM,
    railPosts: railed * (Math.ceil(metres / facts.build.postEveryM) + 1),
    toeM: (toe.left ? metres : 0) + (toe.right ? metres : 0) + toeEnds,
  };
}

/** Its way up and the pieces between its stretches. */
function upsOf(walk: SteelWalk) {
  const pieces = (piece: string) =>
    (walk.joins ?? []).filter((join) => join.piece === piece).length;
  const up = walkUpOf(walk);
  return {
    gates: up?.gate === true ? 1 : 0,
    ladders: (up?.kind === 'ladder' ? 1 : 0) + pieces('ladder'),
    stairs: (up?.kind === 'stairs' ? 1 : 0) + pieces('stairs'),
    bridges: pieces('bridge'),
    stepPieces: pieces('step'),
  };
}

/** What sits on the roof under the grating: short rails and their screws, seam clamps, hook bolts, clips, steps. */
function fixingsOf(walk: SteelWalk, facts: WalkCountFacts, metres: number, lines: number) {
  const { build } = facts;
  const kind = kindOf(walk);
  const across = Math.ceil(metres / build.gratingSpanM) + 1;
  const shortRails = kind === 'sheet' || kind === 'staging' ? across : 0;
  return {
    gratings: GRATING_WALKS.has(kind)
      ? walk.line
          .slice(1)
          .reduce(
            (sum, to, i) =>
              sum + Math.ceil(apart(walk.line[i] as GroundPoint, to) / build.gratingStockM),
            0,
          )
      : 0,
    shortRails,
    screws: shortRails * facts.screwsEach,
    clamps: kind === 'seam' ? (Math.ceil(metres / build.seamClampEveryM) + 1) * 2 : 0,
    hookBolts: walk.fix === 'hookbolt' ? across * 2 : 0,
    clips: GRATING_WALKS.has(kind) ? across * Math.max(2, lines) : 0,
    steps: kind === 'steps' ? Math.ceil(metres / build.stepEveryM) + 1 : 0,
  };
}

export function walkCountOf(walk: SteelWalk, facts: WalkCountFacts): WalkCount {
  const { build } = facts;
  const kind = kindOf(walk);
  const metres = lengthOf(walk.line);
  const areaM2 = metres * walk.widthM.metres;
  const carried = carriedOf(walk, facts, metres);
  const rails = railsOf(walk, facts, metres);
  const { stepPieces, ...ups } = upsOf(walk);
  const fixings = fixingsOf(walk, facts, metres, carried.stringerLines);
  const section = (key: string) => facts.sections.find((one) => one.key === key)?.kgM ?? 0;
  const laid = GRATING_WALKS.has(kind) || kind === 'pads' || kind === 'pavers';
  const kg =
    (laid ? areaM2 * kgM2Of(walk, build) : 0) +
    carried.stringerM * section(build.stringer) +
    (rails.railM * RAIL_BARS + rails.railPosts * POST_M) * section(build.railPipe);
  const { stringerM: _m, ...carries } = carried;
  return {
    metres,
    areaM2,
    ...carries,
    ...fixings,
    steps: fixings.steps + stepPieces,
    ...rails,
    ...ups,
    kg,
    legs: carried.brackets,
    legKg: carried.brackets > 0 ? kg / carried.brackets : null,
  };
}
