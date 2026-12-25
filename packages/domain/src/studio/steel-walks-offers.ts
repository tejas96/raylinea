import { pointInside } from './roof-shape';
import type { SteelWalk } from './steel-ground';
import {
  type WalkAsk,
  type WalkOffer,
  type WalkOfferGroup,
  type WalkOffers,
  type WalksReach,
  walkOfferGroupOf,
  walkOffersLookOf,
} from './steel-walks-asked';
import type { LaneRoom } from './steel-walks-clear';
import {
  systemMetres,
  walkDraftOf,
  walkLanesOf,
  walkStandOf,
  walkUpsAsked,
} from './steel-walks-drafts';
import { walksRoomOf } from './steel-walks-edit';
import {
  type WalkKindName,
  walkFloorStands,
  walkKindFirst,
  walkKindsOf,
  walkStartOf,
} from './steel-walks-kinds';
import { nearestLane, routeOf, rowLanesOf, sameLane, type WalkLane } from './steel-walks-lanes';
import { panelsInReach, type WalkFloors, walkFloorsOf, walkReachOf } from './steel-walks-reach';
import {
  apart,
  lengthOf,
  nearestOn,
  WALK_MEETS_M,
  type WalkRoof,
  type WalkSite,
  type WalkStand,
  type WalkUp,
} from './steel-walks-site';

/**
 * The walkways the studio offers: from each roof's way up to
 * its rows, in the gaps between them, and as many more as bring every panel in reach — each ticked or not,
 * none saved until a person says yes. A floor a person may stand on needs only its way in and the narrow
 * gaps kept free; a sheet, a cover, a fragile roof or tall frames need a walkway to every row.
 */

/** A gap wider than this between rows is open floor: nothing to keep free there. */
const OPEN_GAP_M = 3;
/** Past this many lanes on one roof, each is not weighed by the panels it brings in reach. */
const MANY_LANES = 40;

/** One roof as its offers are worked out: its lanes, each one's kind, and a maker of offers. */
interface RoofAsk {
  readonly ask: WalkAsk;
  readonly roof: WalkRoof;
  readonly site: WalkSite;
  readonly lanes: readonly WalkLane[];
  readonly room: LaneRoom;
  /** The floor round each row, worked out once for every count of reach. */
  readonly floors: WalkFloors;
  /** One lane offered; a way in names the place people come up that it starts from. */
  readonly offer: (lane: WalkLane, brings: number, from?: WalkUp) => WalkOffer;
}

function roofAskOf(ask: WalkAsk, roof: WalkRoof, floors: WalkFloors): RoofAsk | null {
  const { walkway } = ask;
  const rows = ask.site.rows.filter((row) => row.on === roof.id);
  if (rows.length === 0) return null;
  const fits = walkKindsOf(roof, rows, ask.headRoomM);
  const floorKind = walkKindFirst(fits, false);
  const raisedFits = fits.some((fit) => fit.kind === 'raised' && fit.fits);
  const start = walkStartOf(ask.use, walkway);
  const room: LaneRoom = {
    halfM: start.widthM / 2,
    clearM: ask.clearM,
    fragileM: floorKind === 'staging' ? 0 : walkway.build.fragileKeepM,
  };
  const site = { ...ask.site, rows };
  const had = walkLanesOf(ask.walks.filter((walk) => walk.on === roof.id));
  const lanes = rowLanesOf(roof, site, room).filter(
    (lane, i, all) =>
      !all.slice(0, i).some((before) => sameLane(before, lane, room.halfM)) &&
      !had.some((walk) => sameLane(walk, lane, room.halfM)),
  );
  const lowOf = (lane: WalkLane) => {
    const served = rows.filter((row) => lane.rows.includes(row.number) && row.tall);
    return served.length === 0 ? null : Math.min(...served.map((row) => row.lowM));
  };
  const kindOf = (lane: WalkLane): WalkKindName =>
    lane.tall && raisedFits && lane.why !== 'way_in' ? 'raised' : floorKind;
  let made = 0;
  const offer = (lane: WalkLane, brings: number, from?: WalkUp): WalkOffer => {
    const wayIn = lane.why === 'way_in';
    const draft = walkDraftOf(ask, roof, lane.line, kindOf(lane), {
      widthM: start.widthM,
      lowM: lowOf(lane),
      wayIn: from ?? null,
    });
    made += 1;
    return {
      key: `${roof.id}:${lane.why}:${lane.rows.join('-')}:${made}`,
      ...{ why: lane.why, rows: lane.rows, freeM: lane.freeM, brings, draft },
      lengthM: lengthOf(lane.line),
      wayIn: wayIn && walkway.rule?.wayIn != null,
    };
  };
  return { ask, roof, site, lanes, room, floors, offer };
}

type StoodOn = Pick<SteelWalk, 'kind' | 'on' | 'line' | 'widthM'>;

/** Where people stand to clean: an inspection walkway under the panels is for looking, and brings none in reach. */
const standsOf = (walks: readonly StoodOn[]): WalkStand[] =>
  walks.filter((walk) => walk.kind !== 'under').map(walkStandOf);

/** A floor to stand on: only the narrow gaps between rows are kept free. */
const floorPicks = ({ lanes, offer }: RoofAsk): WalkOffer[] =>
  lanes
    .filter((lane) => lane.why === 'between' && (lane.freeM ?? 0) <= OPEN_GAP_M)
    .map((lane) => offer(lane, 0));

/** Every row needs a walkway: each in turn the one that brings most panels in reach. */
function reachPicks(
  { ask, site, lanes, room, floors, offer }: RoofAsk,
  stands: WalkStand[],
): WalkOffer[] {
  // A big roof: a walkway in every gap and before the first row, without weighing each one.
  if (lanes.length > MANY_LANES)
    return lanes
      .filter((lane) => lane.why === 'between' || lane.why === 'front')
      .map((lane) => offer(lane, 0));
  const picked: WalkOffer[] = [];
  const reach = (with_: readonly WalkStand[]) =>
    panelsInReach(walkReachOf(site, with_, ask.reachM, floors));
  let left = [...lanes];
  let had = reach(stands);
  for (;;) {
    const weighed = left.map((lane) => {
      const stand = { on: lane.on, line: lane.line, halfM: room.halfM };
      return { lane, gain: reach([...stands, stand]) - had };
    });
    const best = weighed.sort((p, q) => q.gain - p.gain)[0];
    if (best === undefined || best.gain <= 0) break;
    const made = offer(best.lane, best.gain);
    picked.push(made);
    stands.push(walkStandOf(made.draft));
    had += best.gain;
    left = left.filter((lane) => lane !== best.lane);
  }
  return picked;
}

/** The walkways picked on a roof, the stairs of each clear of the others. */
function upsApart(ask: WalkAsk, picked: readonly WalkOffer[]): WalkOffer[] {
  const drafts = picked.map((one) => one.draft);
  const asked = walkUpsAsked(drafts, walkStartOf(ask.use, ask.walkway).up, ask);
  return picked.map((one, i) => ({ ...one, draft: asked[i] ?? one.draft }));
}

/**
 * Where a way in may end: a raised walkway offered is met at its own stairs or ladder (a lane of one
 * point), any other at its nearest point; with none offered, the nearest lane.
 */
function wayInEnds(roof: WalkRoof, picked: readonly WalkOffer[], lanes: readonly WalkLane[]) {
  if (picked.length === 0) return lanes;
  return picked.map((one): WalkLane => {
    const { draft } = one;
    const up = draft.heightM === undefined ? undefined : draft.up;
    const line = up === undefined ? draft.line : [up.at, up.at];
    return { on: roof.id, why: one.why, rows: one.rows, line, freeM: null, tall: false };
  });
}

/** A walkway the design has starts at this place people come up, or passes by it: its way in is laid. */
const wayInLaid = (walks: readonly SteelWalk[], up: WalkUp): boolean =>
  walks.some(
    (walk) =>
      walk.on === up.on &&
      ((walk.up !== undefined && apart(walk.up.at, up.at) <= WALK_MEETS_M) ||
        nearestOn(walk.line, up.at).off <= WALK_MEETS_M),
  );

/**
 * From each place people come up on the roof — its door or hatch, or a way up a person marked — to the
 * nearest walkway offered, or to the nearest row where none is; none where a walkway already starts there.
 */
function wayInPicks(roofAsk: RoofAsk, picked: readonly WalkOffer[]): WalkOffer[] {
  const { ask, roof, lanes, room, offer } = roofAsk;
  const wayIn = ask.walkway.rule?.wayIn;
  const half = walkFloorStands(roof) && wayIn != null ? wayIn.widthM / 2 : room.halfM;
  const ends = wayInEnds(roof, picked, lanes);
  return ask.site.ups
    .filter((up) => up.on === roof.id && !wayInLaid(ask.walks, up))
    .flatMap((up): WalkOffer[] => {
      const near = nearestLane(ends, up.at);
      if (near === null || near.far <= half) return [];
      // The hatch or door a way in starts from is where a person steps out, and a row with head room
      // under it is walked under: neither keeps the way off.
      const things = roofAsk.site.things.filter((thing) => !pointInside(up.at, thing.ring));
      const rows = roofAsk.site.rows.filter((row) => row.lowM < ask.headRoomM);
      const site = { ...roofAsk.site, rows, things };
      const line = routeOf(up.at, near.to, roof, site, { ...room, halfM: half });
      if (line === null) return [];
      const lane: WalkLane = {
        on: roof.id,
        why: 'way_in',
        rows: near.lane.rows,
        line,
        freeM: null,
        tall: false,
      };
      const made = offer(lane, 0, up);
      return [{ ...made, draft: { ...made.draft, widthM: systemMetres(half * 2) } }];
    });
}

/**
 * The offers in the order the design's room takes them: those that build something as found (the way
 * in first), then the free paths, each the one that brings most panels in reach, else the one beside the
 * most panels.
 */
function rankedOf(offers: readonly WalkOffer[], site: WalkSite): WalkOffer[] {
  const beside = (offer: WalkOffer) =>
    site.rows
      .filter((row) => row.on === offer.draft.on && offer.rows.includes(row.number))
      .reduce((sum, row) => sum + row.panels.length, 0);
  const free = offers
    .filter((offer) => walkOfferGroupOf(offer.draft) === 'free')
    .map((offer) => ({ offer, beside: beside(offer) }))
    .sort((p, q) => q.offer.brings - p.offer.brings || q.beside - p.beside)
    .map(({ offer }) => offer);
  return [...offers.filter((offer) => walkOfferGroupOf(offer.draft) !== 'free'), ...free];
}

/** The offers past the design's room, counted by group. */
function outOf(left: readonly WalkOffer[]): WalkOffers['out'] {
  const out: Partial<Record<WalkOfferGroup, number>> = {};
  for (const offer of left) {
    const group = walkOfferGroupOf(offer.draft);
    out[group] = (out[group] ?? 0) + 1;
  }
  return out;
}

/**
 * Every walkway worth offering on the design's roofs that it can still take, and what they bring in
 * reach; the rest counted, so the sheet says why they are left out.
 */
export function walkOffersOf(ask: WalkAsk): WalkOffers {
  const stands = standsOf(ask.walks);
  const floors = walkFloorsOf(ask.site);
  const roofs = ask.site.roofs.filter((roof) => ask.site.rows.some((row) => row.on === roof.id));
  const found = roofs.flatMap((roof) => {
    const roofAsk = roofAskOf(ask, roof, floors);
    if (roofAsk === null) return [];
    const tall = roofAsk.site.rows.some((row) => row.tall);
    const picks =
      walkFloorStands(roof) && !tall ? floorPicks(roofAsk) : reachPicks(roofAsk, stands);
    const picked = upsApart(ask, picks);
    return [...wayInPicks(roofAsk, picked), ...picked];
  });
  // The room takes them in rank; those it takes stand in the order they were found, row by row.
  const ranked = rankedOf(found, ask.site);
  const room = walksRoomOf(ask.walks);
  const kept = new Set(ranked.slice(0, room));
  const offers = found.filter((offer) => kept.has(offer));
  return {
    offers,
    out: outOf(ranked.slice(room)),
    look: walkOffersLookOf(ask.site),
  };
}

/** What the walkways given bring in reach; `floors`: the site's, worked out once for every count. */
export function walksReachOf(
  site: WalkSite,
  walks: readonly StoodOn[],
  reachM: number,
  floors: WalkFloors,
): WalksReach {
  const rows = walkReachOf(site, standsOf(walks), reachM, floors);
  return { panels: rows.reduce((sum, row) => sum + row.panels, 0), inReach: panelsInReach(rows) };
}
