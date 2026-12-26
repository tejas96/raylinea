import { acrossOf, wayOf } from './panel-cross-ways';
import { holdOn } from './panel-holds';
import { type LayAsk, roomLaid } from './panel-lay';
import type { PickedPanel, RoofOffer } from './panel-layout';
import { lowsOn, otherAsks, type RoofAsk, turnOn } from './panel-offers-ask';
import { type LaidRow, laidWithout, rowsInSun, sidesLeft } from './panel-offers-sun';
import { type OfferWork, standingIn, sunMapOf } from './panel-offers-work';
import { type OrderRow, panelsInOrder, worthAfterOf } from './panel-pick';
import { type PanelRoom, type RoofRooms, roomsNoGap } from './panel-room';
import { filledCells, panelCorners, panelSizeOf, panelsInRows } from './panel-rows';
import { rowsSettled } from './panel-settle';
import { offBy, sidesOf } from './panel-sides';
import { roundRows, staysOn } from './panel-stays';
import { type RowStanding, type RowSun, rowSunsOf, sunWithRows } from './panel-sun';
import { sunSidesOn } from './panel-sun-side';
import { tightOf } from './panel-tight';
import { panelWayOf } from './panel-way';
import { edgeShutOn, openEdgeOn, waysOnto } from './panel-way-edges';
import { cellsWalked, walkedBesideIn } from './panel-way-floor';
import { stayingNear } from './panel-way-near';
import { roomWithin } from './panel-work-ground';
import type { PanelKind } from './panels';
import { wallUncheckedOn } from './roof-wall-check';

/**
 * A whole layout offered: every roof that takes panels filled by its own rules, the way
 * to each panel opened, the sun of each panel read, and the order in which they come, so a person sees
 * one finished layout and one yes.
 */

export interface PanelOffer {
  readonly rows: readonly (OrderRow & { readonly standing: RowStanding })[];
  readonly order: readonly PickedPanel[];
  /** What the first 0, 1, 2… panels make together, as panels in full sun on the best plane. */
  readonly worthAfter: readonly number[];
  /** The least sun one of its panels gets, its tilt left out, 0 to 1; 1 with no panel. */
  readonly leastSun: number;
  readonly roofs: readonly RoofOffer[];
}

/** The way is opened by taking panels out this many times at most; fewer on a wide roof. */
const WAY_TRIES = 20;
const WAY_TRIES_WIDE = 3;
/** A roof with more panels than this is a wide one to walk. */
const WIDE_PANELS = 400;

/** The design's panels, and the one a layout is made of. */
const kindsWith = ({ input }: OfferWork, kind: PanelKind): readonly PanelKind[] => [
  ...(input.document.panels?.kinds ?? []),
  kind,
];

/** One room laid, its rows standing. */
function laidIn(work: OfferWork, rooms: RoofRooms, room: PanelRoom, ask: RoofAsk, kind: PanelKind) {
  const { panel } = work.input;
  const hold = holdOn(rooms.mounting, room.side !== null, rooms.material, ask.hold);
  if (hold === null) return [];
  const flatOn = hold === 'flat_on';
  const turnDeg = turnOn(work.input, room, ask.lie, flatOn);
  const wayM = wayOf(work.input.document, work.input.panel);
  const lows = lowsOn(work.input, rooms, ask, hold);
  const ways = acrossOf(work.input, room, hold, turnDeg);
  const [stays, kinds, { ground }] = [ask.stays ?? [], kindsWith(work, kind), room];
  const laid: LayAsk = {
    ...{ kind, hold, lie: ask.lie, flatOn, turnDeg, lows, facts: panel, wayM },
    edgeShut: ask.toEdge !== true && edgeShutOn(work.input, room.roof),
    room: ask.within === undefined ? room : roomWithin(room, ask.within),
    ...(ask.way === undefined ? {} : { way: ask.way }),
    winterGap: work.winterGap,
    more: roundRows(stays, kinds, ground, wayM, panel.gapM),
    sunSides: sunSidesOn(work, room, ask.lie, flatOn),
    sun: sunMapOf(work, room, Math.min(...lows)),
    shady: ask.shady === true,
    closer: ask.closer === true,
  };
  const kept = roomLaid({ ...laid, more: [...ways, ...laid.more] });
  // A place so small that the way across takes its only row: that row is reached from beside it.
  const alone = kept.length === 0 && ways.length > 0 && stays.length === 0;
  const rows = (alone ? roomLaid(laid) : kept).map((row): LaidRow => {
    const size = panelSizeOf(kind.spec, row.way) ?? { alongM: 1, upM: 1 };
    return { ...standingIn(work, room, row, size), side: room.side };
  });
  return rowsSettled(rows, staysOn(stays, kinds, ground));
}

/** Every room of a roof laid, and which of its sides are on. */
function roomsLaid(work: OfferWork, rooms: RoofRooms, ask: RoofAsk, kind: PanelKind) {
  const laid = rooms.rooms.map((room) => ({ room, rows: laidIn(work, rooms, room, ask, kind) }));
  const sloped = laid.filter(({ room }) => room.side !== null);
  const sides = sidesOf(
    sloped.map(({ room, rows }) => ({
      room,
      fits: rows.reduce((sum, { row }) => sum + filledCells(row).length, 0),
    })),
    work.planeShare,
    work.input.panel.sideLimitPercent,
    offBy(ask.sidesOff),
    kind,
  );
  const off = new Set(sides.filter((side) => side.off).map((side) => side.side));
  return {
    sides,
    standing: laid.flatMap(({ room, rows }) =>
      room.side !== null && off.has(room.side) ? [] : rows,
    ),
  };
}

/** Why a roof that could hold panels has none. */
function emptyOf(work: OfferWork, rooms: RoofRooms, ask: RoofAsk, kind: PanelKind) {
  const size = panelSizeOf(kind.spec, 'upright');
  const at = work.input.document.roofs[rooms.roof];
  if (size === null || at === undefined) return null;
  // The sun is read for each room's own ground: a roof laid without its gap is wider than its map.
  const tried = { ...work, sunMaps: new Map() };
  const holds = (some: readonly PanelRoom[]) => {
    tried.sunMaps.clear();
    const laid = roomsLaid(tried, { ...rooms, rooms: some }, { ...ask, shady: true }, kind);
    return laid.standing.length > 0 || laid.sides.some((side) => side.fits > 0);
  };
  const noGap = roomsNoGap(work.input, rooms.roof);
  return tightOf(at, work.input.facts, { rooms: rooms.rooms, noGap, holds }, size);
}

/** One roof laid as it is asked, and in its other ways that leave no more panels out of reach. */
function roofWays(work: OfferWork, rooms: RoofRooms, ask: RoofAsk, kind: PanelKind) {
  const first = roofLaid(work, rooms, ask, kind);
  const panels = panelsInRows(first.standing.map(({ row }) => row));
  const others = otherAsks(work.input, rooms, ask, panels)
    .map((other) => roofLaid(work, rooms, other, kind))
    .filter(({ roof }) => roof.shut <= first.roof.shut);
  return [first, ...others] as const;
}
type RoofWays = ReturnType<typeof roofWays>;

/** The one of a roof's ways that holds the most, by the rows of it that count; the first of two as good. */
function bestOf(
  [first, ...others]: RoofWays,
  left: (rows: readonly LaidRow[]) => readonly LaidRow[],
) {
  const worth = ({ standing }: RoofWays[number]) => {
    const rows = left(standing).map(({ row }) => row);
    return panelsInRows(rows) - rows.reduce((sum, row) => sum + row.low.metres, 0) * LIFT_COSTS;
  };
  return others.reduce(
    (best, each) => {
      const now = worth(each);
      return now > best.worth ? { way: each, worth: now } : best;
    },
    { way: first, worth: others.length === 0 ? 0 : worth(first) },
  ).way;
}
/** Of two that hold as many, the one that lifts its rows less. */
const LIFT_COSTS = 1e-5;

/** One roof laid, and the way on it opened. */
function roofLaid(work: OfferWork, rooms: RoofRooms, ask: RoofAsk, kind: PanelKind) {
  const hold = holdOn(
    rooms.mounting,
    rooms.rooms.some((room) => room.side !== null),
    rooms.material,
    ask.hold,
  );
  const { sides, standing: laid } = roomsLaid(work, rooms, ask, kind);
  const level = rooms.rooms.find((room) => room.side === null);
  const empty = rooms.none === null && sides.every((side) => side.fits === 0) && laid.length === 0;
  const none: RoofOffer = {
    ...{ on: rooms.on, none: rooms.none, hold, sides, noWayUp: false, shut: 0 },
    openEdge: level !== undefined && laid.length > 0 && openEdgeOn(work.input, rooms.roof),
    tight: empty ? emptyOf(work, rooms, ask, kind) : null,
    wallUnchecked:
      level !== undefined && laid.length > 0 && wallUncheckedOn(work.input, rooms.roof),
  };
  const beside = walkedBesideIn(work.input);
  const walked = laid.filter(({ row }) => beside(row));
  if (level === undefined || walked.length === 0) return { standing: laid, roof: none };
  const wayM = wayOf(work.input.document, work.input.panel);
  const cells = walked.flatMap((each) =>
    filledCells(each.row).map((cell) => ({
      each,
      cell,
      quad: panelCorners(each.row, each.lay, cell),
    })),
  );
  // The rows that stay are walked round too: a new panel that shuts one, or a thing behind it, goes.
  const stay = (ask.stays ?? []).filter(beside);
  const kinds = kindsWith(work, kind);
  const on = { input: work.input, roof: rooms.roof, rows: stay, kinds, thingWayM: wayM };
  const quads = cells.map(({ quad }) => quad);
  if (stay.length > 0 && stayingNear(on)(quads)) {
    const noWayUp = waysOnto(work.input, rooms.roof).length === 0;
    return { standing: laid, roof: { ...none, noWayUp } };
  }
  const kept = cellsWalked(stay, kinds);
  const panels = [...quads, ...kept.map(({ quad }) => quad)];
  const stays = new Set(kept.map((_, i) => cells.length + i));
  const way = panelWayOf(
    { ...work.input, roof: rooms.roof, panels, stays, thingWayM: wayM },
    panels.length > WIDE_PANELS ? WAY_TRIES_WIDE : WAY_TRIES,
  );
  const gone = new Map<LaidRow, Set<number>>();
  for (const i of way.taken) {
    const { each, cell } = cells[i] as (typeof cells)[number];
    gone.set(each, (gone.get(each) ?? new Set()).add(cell));
  }
  const standing = laid.flatMap((each) => {
    const taken = gone.get(each);
    return taken === undefined ? [each] : laidWithout(each, taken);
  });
  return {
    // What is left of a row has a place of its own.
    standing: rowsSettled(standing, staysOn(ask.stays ?? [], kinds, level.ground)),
    roof: { ...none, noWayUp: way.noWayUp, shut: way.shut.length },
  };
}

/**
 * The layout of the roofs asked for, whole: every panel that fits and gets its sun, and the order they come
 * in. `beside`: the rows that stay, which shade the new ones.
 */
export function panelOfferOf(
  work: OfferWork,
  kind: PanelKind,
  asks: readonly RoofAsk[],
  beside: readonly RowStanding[] = [],
): PanelOffer {
  const { blockers, panel } = work.input;
  const shady = new Set(asks.flatMap(({ on, shady }) => (shady === true ? [on] : [])));
  const inSun = (rows: readonly LaidRow[]) =>
    rowsInSun(rows, (some) => rowSunsOf(some, blockers, work.samples, work.planeShare, beside), {
      limitPercent: panel.shadeLimitPercent,
      shady,
    });
  const laid = asks.flatMap((ask) => {
    const rooms = work.roomsFor(ask).find((each) => each.on === ask.on);
    if (rooms === undefined) return [];
    // Of several ways the best is the one that holds the most in the sun, not before its shady panels leave.
    const best = bestOf(roofWays(work, rooms, ask, kind), (rows) =>
      shady.has(ask.on) ? rows : inSun(rows).rows,
    );
    return [{ ask, rooms, ...best }];
  });
  const { rows: standing, suns } = inSun(laid.flatMap((each) => each.standing));
  /** What a roof says of itself, by the panels that are left on it. */
  const roofNow = ({ ask, rooms, roof, standing: all }: (typeof laid)[number]): RoofOffer => {
    const left = standing.filter(({ row }) => row.on === roof.on);
    if (panelsInRows(left.map(({ row }) => row)) === panelsInRows(all.map(({ row }) => row))) {
      return roof;
    }
    const sides = sidesLeft(roof, left);
    if (left.length > 0) return { ...roof, sides };
    // With no panel on it there is nobody to reach one, and no edge to warn of.
    const none = { shut: 0, openEdge: false, wallUnchecked: false, noWayUp: false };
    return { ...roof, sides, ...none, tight: emptyOf(work, rooms, ask, kind) };
  };
  const rows = standing.map((each, i) => ({
    ...{ row: each.row, lay: each.lay, standing: each },
    sun: suns[i] as RowSun,
  }));
  const order = panelsInOrder(rows);
  return {
    rows,
    order,
    worthAfter: worthAfterOf(rows, order),
    leastSun: suns.reduce(
      (least, { panels }) => panels.reduce((low, at) => Math.min(low, sunWithRows(at)), least),
      1,
    ),
    roofs: laid.map(roofNow),
  };
}
