import type { SteelMarketFacts } from '../format/steel-facts';
import type { GroundPoint } from './ground';
import type { SteelUse, SteelWalk } from './steel-ground';
import { walkCarriersOf } from './steel-walks-count';
import {
  type WalkKindName,
  walkFixFirst,
  walkFloorStands,
  walkMadeFirst,
  walkRaised,
  walkRoofFragile,
  walkStartOf,
} from './steel-walks-kinds';
import type { WalkLane } from './steel-walks-lanes';
import type { WalkRoof, WalkStand, WalkUp } from './steel-walks-site';
import { type WalkUpFacts, walkUpFor, walkUpMade } from './steel-walks-up';

/**
 * A walkway as the studio first lays it: its kind's own fixing and material, the width
 * and the way up how often people come sets, rails on both sides and closed ends on a raised one, the
 * market's hand rails on the way in. Nothing here is saved until a person says yes.
 */

/** A walkway as it is offered or drawn: everything but its id, given once a person adds it. */
export type WalkDraft = Omit<SteelWalk, 'id'>;

/** What a walkway's draft reads of the design and the market. */
export interface WalkDraftFacts extends WalkUpFacts {
  readonly walkway: SteelMarketFacts['walkway'];
  readonly use: SteelUse | undefined;
}

/** What the offer stands for, as its card names it. */
export type WalkOffersLook = 'floor' | 'sheet' | 'cover' | 'tiles' | 'fragile' | 'tall';

/**
 * No one may walk there without a walkway: every look but a floor to stand on. Its first offer
 * stands by itself, and an offer put off waits as one line at the head of All steel until a
 * walkway is laid.
 */
export const walkLookAsks = (look: WalkOffersLook): boolean => look !== 'floor';

/** A raised walkway's grating stands this far under the low edge of the row it serves: ours, confirm. */
const UNDER_LOW_M = 0.3;
const STEP_M = 0.05;
const TILE_LIKE = new Set(['slate', 'asphalt_shingle']);

export const systemMetres = (metres: number) => ({ metres, setBy: 'system' as const });
const floorDown = (metres: number) => Math.max(0, Math.floor(metres / STEP_M) * STEP_M);

/** A raised walkway's height to start: under the low edge of the row it serves; 0 with no row. */
export const walkHeightUnder = (lowM: number | null): number =>
  floorDown((lowM ?? UNDER_LOW_M) - UNDER_LOW_M);

export function walkLookOf(
  roof: Pick<WalkRoof, 'material' | 'slopeDeg'>,
  tall: boolean,
): WalkOffersLook {
  if (tall) return 'tall';
  if (walkRoofFragile(roof)) return 'fragile';
  if (walkFloorStands(roof)) return 'floor';
  if (roof.material === 'membrane' || roof.material === 'gravel_built_up') return 'cover';
  if (roof.material.endsWith('tile') || TILE_LIKE.has(roof.material)) return 'tiles';
  return 'sheet';
}

const OPEN = { left: 'none', right: 'none', start: 'none', end: 'none' } as const;
const NO_TOE = { left: false, right: false } as const;

/**
 * The edges a kind starts with: a raised walkway's rails on both sides and closed ends, toe boards; a
 * staging's rails on both sides; the way in's hand rails; else none.
 */
export function walkEdgesFirst(kind: string, handRails: boolean): WalkDraft['edges'] {
  if (walkRaised(kind))
    return {
      left: 'rail',
      right: 'rail',
      start: 'rail',
      end: 'rail',
      toe: { left: true, right: true },
    };
  return handRails || kind === 'staging'
    ? { ...OPEN, left: 'rail', right: 'rail', toe: NO_TOE }
    : { ...OPEN, toe: NO_TOE };
}

/**
 * A walkway's way up: a raised one's stairs, where they have room, or ladder at the end nearer the door,
 * with its gate; the way in's own start — its door, or the ladder at a way up a person marked; none for
 * the others.
 */
function upOf(
  facts: WalkDraftFacts,
  roof: WalkRoof,
  walk: Pick<WalkDraft, 'on' | 'line' | 'widthM' | 'heightM'>,
  wayIn: WalkUp | null,
): WalkDraft['up'] {
  if (walk.heightM !== undefined) {
    const ups = facts.site.ups.filter((up) => up.on === roof.id);
    const door = ups.find((up) => up.door) ?? ups[0];
    const near = door?.at ?? (walk.line[0] as GroundPoint);
    return walkUpFor(walk, walkStartOf(facts.use, facts.walkway).up, near, facts);
  }
  if (wayIn === null) return undefined;
  const climb = { climbM: roof.upM, raised: false };
  return walkUpMade(wayIn.door ? 'door' : 'ladder', wayIn.at, climb, facts.walkway);
}

/**
 * Walkways offered together with the way up asked for: each raised one's stairs or ladder keeps off the
 * others too.
 */
export const walkUpsAsked = (
  drafts: readonly WalkDraft[],
  kind: 'stairs' | 'ladder',
  facts: WalkUpFacts,
): readonly WalkDraft[] =>
  drafts.map((draft) => {
    if (draft.heightM === undefined || draft.up === undefined) return draft;
    const walks = [...facts.walks, ...drafts.filter((other) => other !== draft)];
    return { ...draft, up: walkUpFor(draft, kind, draft.up.at, { ...facts, walks }) };
  });

/** A walkway's draft along a line, each part as its kind starts. */
export function walkDraftOf(
  facts: WalkDraftFacts,
  roof: WalkRoof,
  line: readonly GroundPoint[],
  kind: WalkKindName,
  extra: {
    readonly widthM: number;
    readonly lowM: number | null;
    /** The way in: the place people come up that it starts from. */
    readonly wayIn: WalkUp | null;
  },
): WalkDraft {
  const place = {
    on: roof.id,
    line,
    widthM: systemMetres(extra.widthM),
    ...(walkRaised(kind) ? { heightM: systemMetres(walkHeightUnder(extra.lowM)) } : {}),
  };
  const legsNear = walkCarriersOf(place, facts.site.legs).length > 0;
  const handRails = extra.wayIn !== null && facts.walkway.rule?.wayIn?.rails === true;
  const up = upOf(facts, roof, place, extra.wayIn);
  return {
    ...place,
    kind,
    made: walkMadeFirst(kind),
    fix: walkFixFirst(kind, legsNear),
    edges: walkEdgesFirst(kind, handRails),
    ...(up === undefined ? {} : { up }),
  };
}

/** Each stretch of the walkways a design has, as lanes: what they cover is not offered again. */
export const walkLanesOf = (walks: readonly SteelWalk[]): WalkLane[] =>
  walks.flatMap((walk) =>
    walk.line.slice(1).map((to, i) => ({
      on: walk.on,
      why: 'beside' as const,
      rows: [],
      line: [walk.line[i] as GroundPoint, to],
      freeM: null,
      tall: false,
    })),
  );

/** Where a person stands on a walkway: along its middle, half its width either side. */
export const walkStandOf = (walk: Pick<SteelWalk, 'on' | 'line' | 'widthM'>): WalkStand => ({
  on: walk.on,
  line: walk.line,
  halfM: walk.widthM.metres / 2,
});
