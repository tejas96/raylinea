import {
  type GroundPoint,
  linesAdded,
  type SteelMarketFacts,
  type SteelWalk,
  type StudioDocument,
  safetyRemoved,
  WALK_KIND_PARTS,
  type WALK_UPS,
  type WalkFix,
  type WalkKindName,
  type WalkOffers,
  type WalkPathChange,
  type WalkSite,
  type WalkUpFacts,
  walkCarriersOf,
  walkChanged,
  walkEdgesFirst,
  walkFixFirst,
  walkHeightUnder,
  walkMadeFirst,
  walkRaised,
  walkStairsEndOf,
  walkStartOf,
  walksChanged,
  walkUpFor,
  walkUpMade,
  walkUpsAsked,
} from '@raylinea/domain';
import { aKey } from '../client/creation-key';
import type { WalksPage } from './steel-walks-page';
import type { WalkEdgeChoice } from './steel-walks-view';

/**
 * One walkway's choices as changes of the design: each takes the walkway as it
 * stands and gives it changed, so *This walkway* and *All walkways* make the same change. A lifeline is
 * the Panels step's own part: choosing it runs one along the walkway, in the same Undo step.
 */

const person = (metres: number) => ({
  metres: Math.round(metres * 100) / 100,
  setBy: 'person' as const,
});

/** What a walkway's way up reads of the design: `walks`, the others it keeps off. */
export const walkUpFactsOf = (
  site: WalkSite,
  facts: SteelMarketFacts,
  walks: readonly SteelWalk[],
): WalkUpFacts => ({
  ...{ site, walks, walkway: facts.walkway },
  ...{ headRoomM: facts.rules.headRoomM, clearM: facts.clearM.person },
});

/** The paths offered as the list's answers make the raised ones: their rails or none, stairs or a ladder up. */
export function offersAskedOf(
  offers: WalkOffers,
  raised: WalksPage['raised'],
  facts: WalkUpFacts,
): WalkOffers {
  if (raised.rails && raised.up === null) return offers;
  const drafts = offers.offers.map((offer) => offer.draft);
  const asked = raised.up === null ? drafts : walkUpsAsked(drafts, raised.up, facts);
  return {
    ...offers,
    offers: offers.offers.map((offer, i) => {
      const draft = asked[i] ?? offer.draft;
      return draft.heightM === undefined || raised.rails
        ? { ...offer, draft }
        : { ...offer, draft: { ...draft, edges: walkEdgesFirst('path', false) } };
    }),
  };
}

/** The height a raised walkway starts at under the nearest tall row of its roof. */
function raisedStartM(walk: SteelWalk, site: WalkSite): number {
  const tall = site.rows.filter((row) => row.on === walk.on && row.tall);
  return walkHeightUnder(tall.length === 0 ? null : Math.min(...tall.map((row) => row.lowM)));
}

/**
 * A way up as another kind keeps it: onto a raised walkway it takes that height's guard and a gate; a
 * raised one's stairs or ladder and its gate go with its height, a roof door stays.
 */
function upKept(walk: SteelWalk, heightM: number | null, facts: SteelMarketFacts): SteelWalk['up'] {
  const { up } = walk;
  if (up === undefined || up.kind === 'door') return up;
  if (heightM === null) return walk.heightM === undefined ? up : undefined;
  return walkUpMade(up.kind, up.at, { climbM: heightM, raised: true }, facts.walkway);
}

/**
 * Another kind: its own fixing, a material it may be made of, a height for a raised one; the edges it
 * starts with where they are not those the old kind started with, else as they stand.
 */
export function kindChanged(
  walk: SteelWalk,
  kind: WalkKindName,
  site: WalkSite,
  facts: SteelMarketFacts,
): SteelWalk {
  const parts = WALK_KIND_PARTS[kind];
  const legsNear = walkCarriersOf(walk, site.legs).length > 0;
  const made =
    typeof walk.made === 'object' || (parts.made as readonly string[]).includes(walk.made)
      ? walk.made
      : walkMadeFirst(kind);
  const { heightM: had, up: _up, ...rest } = walk;
  const heightM = walkRaised(kind) ? (had ?? person(raisedStartM(walk, site))) : null;
  const up = upKept(walk, heightM?.metres ?? null, facts);
  const alike =
    walkRaised(walk.kind) === walkRaised(kind) &&
    (walk.kind === 'staging') === (kind === 'staging');
  const handRails = up?.kind === 'door' && facts.walkway.rule?.wayIn?.rails === true;
  return {
    ...rest,
    kind,
    made,
    fix: walkFixFirst(kind, legsNear),
    edges: alike ? walk.edges : walkEdgesFirst(kind, handRails),
    ...(heightM === null ? {} : { heightM }),
    ...(up === undefined ? {} : { up }),
  };
}

/** A fixing the walkway's kind takes; another kind's fixing changes nothing. */
export const fixChanged = (walk: SteelWalk, fix: WalkFix): SteelWalk =>
  (WALK_KIND_PARTS[walk.kind as WalkKindName]?.fixes as readonly string[] | undefined)?.includes(
    fix,
  ) === true
    ? { ...walk, fix }
    : walk;

export const widthChanged = (walk: SteelWalk, metres: number): SteelWalk => ({
  ...walk,
  widthM: person(metres),
});

/** A raised walkway's height; the walkway's way up follows with its guard. */
export function heightChanged(walk: SteelWalk, metres: number, facts: SteelMarketFacts): SteelWalk {
  if (!walkRaised(walk.kind)) return walk;
  const { up } = walk;
  const climb = { climbM: metres, raised: true };
  return {
    ...walk,
    heightM: person(metres),
    ...(up === undefined ? {} : { up: walkUpMade(up.kind, up.at, climb, facts.walkway) }),
  };
}

/** An edge: no rail, a rail, a rail with a toe board; a lifeline is no edge, the side stays open. */
export function edgeChanged(
  walk: SteelWalk,
  side: 'left' | 'right',
  choice: WalkEdgeChoice,
): SteelWalk {
  const rail = choice === 'rail' || choice === 'toe';
  return {
    ...walk,
    edges: {
      ...walk.edges,
      [side]: rail ? 'rail' : 'none',
      toe: { ...walk.edges.toe, [side]: choice === 'toe' },
    },
  };
}

export const endChanged = (walk: SteelWalk, end: 'start' | 'end', closed: boolean): SteelWalk => ({
  ...walk,
  edges: { ...walk.edges, [end]: closed ? 'rail' : 'none' },
});

/**
 * The way up: a ladder or stairs at the end nearer the old one, or the roof door; with the guard the rule
 * asks for its climb and a self-closing gate at its top. `null` takes it away. A raised walkway's stairs
 * go to its other end where only that one has room; with none, they stand as asked and the sheet says so.
 */
export function upChanged(
  walk: SteelWalk,
  kind: (typeof WALK_UPS)[number] | null,
  facts: WalkUpFacts,
): SteelWalk {
  const { up, ...rest } = walk;
  if (kind === null) return rest;
  const near = up?.at ?? (walk.line[0] as GroundPoint);
  const raised = walk.heightM !== undefined;
  const at = raised && kind === 'stairs' ? (walkStairsEndOf(walk, near, facts) ?? near) : near;
  const roofUpM = facts.site.roofs.find((roof) => roof.id === walk.on)?.upM ?? 0;
  const climb = { climbM: walk.heightM?.metres ?? roofUpM, raised };
  return { ...rest, up: walkUpMade(kind, at, climb, facts.walkway) };
}

/** A walkway with no lifeline named on it. */
const unguarded = ({ wires: _all, ...walk }: SteelWalk): SteelWalk => walk;

/**
 * A lifeline along the walkway, one wire a stretch, kept as the Panels step keeps its own, its wires'
 * ids kept on the walkway; or taken away with every wire.
 */
export function lifelineSet(
  document: StudioDocument,
  id: SteelWalk['id'],
  on: boolean,
): StudioDocument | null {
  const walk = document.steel?.walks.find((one) => one.id === id);
  // Gone (an Undo took it): nothing to do.
  if (walk === undefined) return document;
  if (on) {
    if (walk.wires !== undefined) return document;
    const lines = walk.line.slice(1).map((to, i) => ({
      id: aKey(),
      on: walk.on,
      kind: 'lifeline' as const,
      from: walk.line[i] as GroundPoint,
      to,
    }));
    const withLines = linesAdded(document, lines);
    const [first, ...more] = lines.map((line) => line.id);
    if (withLines === null || first === undefined) return null;
    return walkChanged(withLines, id, (one) => ({ ...one, wires: [first, ...more] }));
  }
  const cleared = (walk.wires ?? []).reduce(
    (now, wire) => safetyRemoved(now, { kind: 'lifeline', id: wire }),
    document,
  );
  return walkChanged(cleared, id, unguarded);
}

/**
 * A change of walkways' paths (a point pulled, a corner, a split) with the lifeline of each guarded
 * one laid again along its new path, in the same change: a wire never stays where the walkway was.
 * `walks` are the walkways the change leaves guarded, by id: a split names both stretches.
 */
export function pathChanged(
  document: StudioDocument,
  id: SteelWalk['id'],
  change: (now: StudioDocument) => WalkPathChange | null,
): StudioDocument | null {
  const walk = document.steel?.walks.find((one) => one.id === id);
  if (walk?.wires === undefined) return change(document)?.document ?? null;
  const freed = lifelineSet(document, id, false);
  const changed = freed === null ? null : change(freed);
  if (changed === null) return null;
  return changed.walks.reduce<StudioDocument | null>(
    (now, each) => (now === null ? null : lifelineSet(now, each, true)),
    changed.document,
  );
}

/** A change to this walkway, or to every walkway with *All walkways*. */
export const changedBy = (
  document: StudioDocument,
  id: SteelWalk['id'],
  all: boolean,
  change: (walk: SteelWalk) => SteelWalk,
): StudioDocument | null =>
  all ? walksChanged(document, change) : walkChanged(document, id, change);

/**
 * The start width and way up how often people come sets, for a walkway nobody changed: stairs only onto a
 * raised one, and only where they have room.
 */
export function startApplied(
  walk: SteelWalk,
  market: SteelMarketFacts,
  use: Parameters<typeof walkStartOf>[0],
  facts: WalkUpFacts,
): SteelWalk {
  // A width a person set stays, and so does the way in's, which the market's rule sets.
  if (walk.widthM.setBy === 'person' || walk.up?.kind === 'door') return walk;
  const start = walkStartOf(use, market.walkway);
  const wide = { ...walk, widthM: { metres: start.widthM, setBy: 'system' as const } };
  const { up } = walk;
  if (up === undefined || walk.heightM === undefined || up.kind === start.up) return wide;
  return { ...wide, up: walkUpFor(wide, start.up, up.at, facts) };
}
