import {
  type GroundPoint,
  ladderGuardOf,
  STEEL_WALK_HEIGHT_M,
  STEEL_WALK_WIDTH_M,
  STEEL_WALKS_MAX,
  type SteelMarketFacts,
  type SteelUse,
  type SteelWalk,
  sideGuarded,
  WALK_KIND_PARTS,
  type WalkCount,
  type WalkFault,
  type WalkId,
  type WalkKindName,
  type WalkMadeName,
  type WalkOffer,
  type WalkOffers,
  type WalkSite,
  type WalkStart,
  type WalksReach,
  type WalkWhere,
  walkAlongRidge,
  walkKindsOf,
  walkLengthOf,
  walkOfferGroupOf,
  walkSlopeOf,
  walkSplitAt,
  walkStartOf,
  walksRoomOf,
  walkToRight,
  walkUpOf,
} from '@raylinea/domain';
import { steelLengthIn } from './steel-length-typing';
import { offerLinesOf } from './steel-walks-offer-lines';
import type {
  WalkBuilt,
  WalkEdgeChoice,
  WalkOfferView,
  WalkOneView,
  WalkSaidAs,
  WalkShapeView,
  WalksOffersView,
} from './steel-walks-view';

/** The views of the walkways: the list offered, one walkway's sheet, its shape. */

type Walkway = SteelMarketFacts['walkway'];

export const walkNumberOf = (id: WalkId): number => Number.parseInt(id.slice(1), 10);

const madeOf = (made: SteelWalk['made']): WalkMadeName | 'own' =>
  typeof made === 'object' ? 'own' : (made as WalkMadeName);

function offerViewOf(
  offer: WalkOffer,
  site: WalkSite,
  walkway: Walkway,
  unticked: ReadonlySet<string>,
  up: WalkStart['up'],
): WalkOfferView {
  const { draft } = offer;
  const roof = site.roofs.find((one) => one.id === draft.on);
  const wayIn = walkway.rule?.wayIn ?? null;
  return {
    key: offer.key,
    why: offer.why,
    rows: offer.rows,
    lengthM: offer.lengthM,
    freeM: offer.freeM,
    narrow: offer.freeM !== null && offer.freeM < walkway.busyWidthM,
    brings: offer.brings,
    ticked: !unticked.has(offer.key),
    wayIn: offer.wayIn && wayIn !== null ? wayIn : null,
    door: draft.up?.kind === 'door',
    kind: draft.kind as WalkKindName,
    made: madeOf(draft.made),
    widthM: draft.widthM.metres,
    heightM: draft.heightM?.metres ?? null,
    fix: draft.fix as WalkOfferView['fix'],
    ridge: walkAlongRidge(offer.why, roof),
    noStairs: up === 'stairs' && draft.heightM !== undefined && draft.up?.kind === 'ladder',
  };
}

/** What a walkway is, as it is named: a path on the floor by what is built on it. */
export function walkSaidOf(walk: SteelWalk): WalkSaidAs {
  const kind = walk.kind as WalkKindName;
  if (kind !== 'path') return kind;
  const group = walkOfferGroupOf(walk);
  if (group === 'free') return 'path';
  return walk.wires !== undefined && walk.edges.left !== 'rail' && walk.edges.right !== 'rail'
    ? 'path_lifeline'
    : 'path_rails';
}

/** What a walkway on the floor builds, as its foot names it: its own rails, toe boards, posts, a lifeline. */
function builtOf(walk: SteelWalk, count: WalkCount, site: WalkSite): WalkBuilt | null {
  if (walk.kind !== 'path') return null;
  const own = (side: 'left' | 'right', sign: 1 | -1) =>
    walk.edges[side] === 'rail' && !sideGuarded(walk, sign, site.guards);
  const sides = Number(own('left', -1)) + Number(own('right', 1));
  const rails = sides === 2 ? 'both' : sides === 1 ? 'one' : count.railM > 0 ? 'ends' : null;
  const { toe: board } = walk.edges;
  const toes = Number(own('left', -1) && board.left) + Number(own('right', 1) && board.right);
  const toe = toes === 2 ? 'both' : toes === 1 ? 'one' : null;
  const lifeline = walk.wires !== undefined;
  if (rails === null && !lifeline) return null;
  return { rails, toe, posts: count.railPosts, lifeline };
}

export function offersViewOf(input: {
  readonly offers: WalkOffers;
  readonly site: WalkSite;
  readonly facts: SteelMarketFacts;
  readonly use: SteelUse | undefined;
  readonly unticked: ReadonlySet<string>;
  readonly raised: { readonly rails: boolean; readonly up: 'stairs' | 'ladder' | null };
  readonly first: boolean;
  readonly walks: readonly SteelWalk[];
  /** Where each of `walks` runs (`walkWheresOf`). */
  readonly where: (walk: SteelWalk) => WalkWhere;
  /** The faults of `walks` (`walkFaultsOf`). */
  readonly faults: readonly WalkFault[];
  /** What the walkways laid and ticked bring in reach (`useWalksReach`). */
  readonly reach: WalksReach | null;
  /** The list is of a moment before: it stands, but nothing is added from it. */
  readonly refreshing: boolean;
  /** The newer list could not be worked out: *Try again*; `null` otherwise. */
  readonly failed: (() => void) | null;
}): WalksOffersView {
  const { offers, site, facts, unticked, use } = input;
  const start = walkStartOf(use, facts.walkway);
  const anyRaised = offers.offers.some((offer) => offer.draft.heightM !== undefined);
  const up = input.raised.up ?? start.up;
  const views = offers.offers.map((offer) => offerViewOf(offer, site, facts.walkway, unticked, up));
  const lines = offerLinesOf(offers, views);
  const ticked = offers.offers.filter((offer) => !unticked.has(offer.key));
  const out = Object.values(offers.out).reduce((sum, n) => sum + (n ?? 0), 0);
  return {
    look: offers.look,
    first: input.first,
    lines,
    found: views.length + out,
    wayIn: views.some((view) => view.why === 'way_in'),
    ticked: ticked.length,
    most: STEEL_WALKS_MAX,
    reach: input.reach,
    reachM: facts.cleaningReachM,
    use: use ?? null,
    start,
    raised: anyRaised ? { rails: input.raised.rails, up } : null,
    noRule: facts.walkway.rule === null,
    none: lines.length === 0,
    full: walksRoomOf(input.walks) === 0,
    refreshing: input.refreshing && input.failed === null,
    failed: input.failed,
    // The first offer stands for walkways not yet laid; from More, those laid come first.
    walks: input.first
      ? []
      : input.walks.map((walk) => ({
          id: walk.id,
          number: walkNumberOf(walk.id),
          said: walkSaidOf(walk),
          where: input.where(walk),
          faults: input.faults.filter(walkToRight).filter((fault) => fault.walk === walk.id),
        })),
  };
}

const choiceOf = (walk: SteelWalk, side: 'left' | 'right'): WalkEdgeChoice => {
  if (walk.edges[side] === 'rail') return walk.edges.toe[side] ? 'toe' : 'rail';
  return walk.wires !== undefined ? 'lifeline' : 'none';
};

export function oneViewOf(input: {
  readonly walk: SteelWalk;
  readonly walks: readonly SteelWalk[];
  readonly site: WalkSite;
  readonly facts: SteelMarketFacts;
  readonly headRoomM: number;
  readonly count: WalkCount;
  readonly faults: readonly WalkFault[];
  readonly where: WalkOneView['where'];
  readonly all: boolean;
}): WalkOneView {
  const { walk, site, facts } = input;
  const kind = walk.kind as WalkKindName;
  const roof = site.roofs.find((one) => one.id === walk.on);
  const kinds = roof === undefined ? [] : walkKindsOf(roof, site.rows, input.headRoomM);
  const parts = WALK_KIND_PARTS[kind] ?? WALK_KIND_PARTS.path;
  const slopeDeg = roof?.slopeDeg ?? 0;
  const rule = facts.walkway.rule;
  const up = walkUpOf(walk);
  return {
    id: walk.id,
    number: walkNumberOf(walk.id),
    kind,
    said: walkSaidOf(walk),
    built: builtOf(walk, input.count, site),
    kinds: [...kinds].sort((a, b) => Number(b.fits) - Number(a.fits)),
    made: typeof walk.made === 'object' ? walk.made : (walk.made as WalkMadeName),
    mades: parts.made,
    widthM: walk.widthM.metres,
    width: steelLengthIn(walk.widthM.metres, false, STEEL_WALK_WIDTH_M, STEEL_WALK_WIDTH_M),
    height:
      walk.heightM === undefined
        ? null
        : steelLengthIn(walk.heightM.metres, false, STEEL_WALK_HEIGHT_M, STEEL_WALK_HEIGHT_M),
    widths: { rare: facts.walkway.widthM, busy: facts.walkway.busyWidthM },
    heightM: walk.heightM?.metres ?? null,
    fixes: parts.fixes,
    fix: walk.fix as WalkOneView['fix'],
    edges: {
      left: choiceOf(walk, 'left'),
      right: choiceOf(walk, 'right'),
      start: walk.edges.start,
      end: walk.edges.end,
    },
    guarded: {
      left: sideGuarded(walk, -1, site.guards),
      right: sideGuarded(walk, 1, site.guards),
    },
    up: up === null ? null : { kind: up.kind, guard: up.guard, gate: up.gate },
    guardFrom: rule === null ? null : ladderGuardOf(rule),
    where: input.where,
    count: input.count,
    faults: input.faults.filter((fault) => fault.walk === walk.id),
    slope: { deg: slopeDeg, ...walkSlopeOf(slopeDeg, facts.walkway.build) },
    all: input.all,
    many: input.walks.length,
    onLegs: walk.kind === 'raised' && walk.fix === 'legs',
  };
}

export function shapeViewOf(input: {
  readonly walk: SteelWalk;
  readonly walks: readonly SteelWalk[];
  readonly at: number | null;
  readonly cut: GroundPoint | null;
  readonly splitting: boolean;
  readonly canAdd: boolean;
}): WalkShapeView {
  const { walk, cut } = input;
  const split = cut === null ? null : walkSplitAt(walk, cut, input.walks);
  return {
    id: walk.id,
    number: walkNumberOf(walk.id),
    corners: walk.line.length,
    lengthM: walkLengthOf(walk.line),
    joins: (walk.joins ?? [])
      .filter((join) => join.piece === undefined)
      .map((join) => walkNumberOf(join.walk)),
    at: input.at,
    splitting: input.splitting,
    cut: split === null ? null : { refused: 'refused' in split ? split.refused : null },
    canAdd: input.canAdd,
  };
}
