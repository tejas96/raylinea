import type { Coordinate } from '../format/areas';
import { acrossOf, wayOf } from './panel-cross-ways';
import type { PlaneShare } from './panel-energy';
import { holdOn } from './panel-holds';
import { roomLaid } from './panel-lay';
import type { PickedPanel, RoofOffer, RowDraft } from './panel-layout';
import { lowsOn, otherAsks, type RoofAsk, turnOn } from './panel-offers-ask';
import { type OrderRow, panelsInOrder, worthAfterOf } from './panel-pick';
import { type PanelRoom, panelRoomsOf, type RoofRooms, type RoomsAs } from './panel-room';
import type { RoomInput } from './panel-room-blocks';
import { filledCells, panelCorners, panelSizeOf, rowLayOf } from './panel-rows';
import { rowsWithout } from './panel-rows-cut';
import { rowsSettled } from './panel-settle';
import { offBy, sidesOf } from './panel-sides';
import { roundRows, staysOn } from './panel-stays';
import {
  planeShareBySun,
  type RowStanding,
  type RowSun,
  rowSunsOf,
  sunWithRows,
} from './panel-sun';
import { type PanelSunMap, panelSunMapOf } from './panel-sun-map';
import { sunSidesOn } from './panel-sun-side';
import { tightOf } from './panel-tight';
import { panelWayOf } from './panel-way';
import { edgeShutOn, openEdgeOn, waysOnto } from './panel-way-edges';
import { cellsWalked, walkedBeside } from './panel-way-floor';
import { stayingNear } from './panel-way-near';
import { type WinterGap, winterGapOf } from './panel-winter-gap';
import { roomWithin } from './panel-work-ground';
import type { PanelKind } from './panels';
import { wallUncheckedOn } from './roof-wall-check';
import type { SunBlockers } from './site-sun-blockers';
import { type SunSample, yearSunSamples } from './site-sunlight';

/**
 * A whole layout offered (`T-M05-004`): every roof that takes panels filled by its own rules, the way
 * to each panel opened, the sun of each panel read, and the order in which they come, so a person sees
 * one finished layout and one yes.
 */

export interface OfferInput extends RoomInput {
  readonly place: Coordinate;
  readonly year: number;
  /** The site's one shade model; `null` where nothing casts. */
  readonly blockers: SunBlockers | null;
  /** By roof: from the picture's place to the shade model's, and how much higher it stands there. */
  readonly stepOf: (roof: number) => RowStanding['step'];
  /** What a plane makes of the best one; `null` until the energy source has answered. */
  readonly planeShare: PlaneShare | null;
}

/** What is worked out once for a design and read by every layout of it. */
export interface OfferWork {
  readonly input: OfferInput;
  readonly roofs: readonly RoofRooms[];
  /** The same roofs as an ask would have them, measured or railed, worked out the first time. */
  readonly roomsFor: (ask: RoomsAs) => readonly RoofRooms[];
  readonly samples: readonly SunSample[];
  readonly winterGap: WinterGap;
  readonly planeShare: PlaneShare;
  readonly sunMaps: Map<string, PanelSunMap>;
}

export function offerWorkOf(input: OfferInput): OfferWork {
  const samples = yearSunSamples(input.place, input.year);
  const skyShare = input.blockers?.sky.share ?? 0;
  const roofs = panelRoomsOf(input);
  const others = new Map<string, readonly RoofRooms[]>();
  return {
    input,
    roofs,
    roomsFor: ({ measured = false, railed = false }) => {
      if (!measured && !railed) return roofs;
      const key = `${measured}:${railed}`;
      const known = others.get(key) ?? panelRoomsOf(input, { measured, railed });
      others.set(key, known);
      return known;
    },
    samples,
    winterGap: winterGapOf(input.place, input.panel, input.year),
    planeShare: input.planeShare ?? planeShareBySun(samples, skyShare, input.place.latitude),
    sunMaps: new Map(),
  };
}

export interface PanelOffer {
  readonly rows: readonly (OrderRow & { readonly standing: RowStanding })[];
  readonly order: readonly PickedPanel[];
  /** What the first 0, 1, 2… panels make together, as panels in full sun on the best plane. */
  readonly worthAfter: readonly number[];
  /** The least sun one of its panels gets, its tilt left out, 0 to 1; 1 with no panel. */
  readonly leastSun: number;
  readonly roofs: readonly RoofOffer[];
}

/** How far over a low edge the sun is read before any row stands: about a panel's middle. */
const EYE_OVER_LOW_M = 0.3;
/** The way is opened by taking panels out this many times at most; fewer on a wide roof. */
const WAY_TRIES = 20;
const WAY_TRIES_WIDE = 3;
/** A roof with more panels than this is a wide one to walk. */
const WIDE_PANELS = 400;
const LEAST_PANELS = 2;

export function sunMapOf(work: OfferWork, room: PanelRoom, lowM: number): PanelSunMap {
  const key = `${room.roof}:${room.side ?? '-'}:${lowM.toFixed(2)}`;
  const known = work.sunMaps.get(key);
  if (known !== undefined) return known;
  const step = work.input.stepOf(room.roof);
  const map = panelSunMapOf(work.input.blockers, room, step, lowM + EYE_OVER_LOW_M, work.samples);
  work.sunMaps.set(key, map);
  return map;
}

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
  const more = acrossOf(work.input, room, hold, turnDeg);
  const [stays, kinds, { ground }] = [ask.stays ?? [], kindsWith(work, kind), room];
  const rows = roomLaid({
    ...{ kind, hold, lie: ask.lie, flatOn, turnDeg, lows, facts: panel, wayM },
    edgeShut: ask.toEdge !== true && edgeShutOn(work.input, room.roof),
    room: ask.within === undefined ? room : roomWithin(room, ask.within),
    ...(ask.way === undefined ? {} : { way: ask.way }),
    winterGap: work.winterGap,
    more: [...more, ...roundRows(stays, kinds, ground, wayM, panel.gapM)],
    sunSides: sunSidesOn(work, room, ask.lie, flatOn),
    sun: sunMapOf(work, room, Math.min(...lows)),
    shady: ask.shady === true,
    closer: ask.closer === true,
  }).map((row) => standingOf(work, room, row, kind));
  return rowsSettled(rows, staysOn(stays, kinds, ground));
}

function standingOf(work: OfferWork, room: PanelRoom, row: RowDraft, kind: PanelKind): RowStanding {
  const size = panelSizeOf(kind.spec, row.way) ?? { alongM: 1, upM: 1 };
  return {
    row,
    lay: rowLayOf(row, size, room.ground),
    ground: room.ground,
    deck: room.deck,
    step: work.input.stepOf(room.roof),
  };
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

/** Why a roof that could hold panels has none: the last thing asked is whether only shade is in the way. */
function emptyOf(work: OfferWork, rooms: RoofRooms, ask: RoofAsk, kind: PanelKind) {
  const size = panelSizeOf(kind.spec, 'upright');
  const at = work.input.document.roofs[rooms.roof];
  if (size === null || at === undefined) return null;
  const tight = tightOf(at, work.input.facts, rooms.rooms, size);
  if (tight.why === 'edge' || ask.shady === true) return tight;
  const { sides, standing } = roomsLaid(work, rooms, { ...ask, shady: true }, kind);
  const fits = standing.length > 0 || sides.some((side) => side.fits > 0);
  return fits ? { ...tight, why: 'shade' as const } : tight;
}

/** One roof laid as it is asked and in its other ways: what holds the most once all is reached. */
function roofBest(work: OfferWork, rooms: RoofRooms, ask: RoofAsk, kind: PanelKind) {
  const panelsOn = ({ standing }: ReturnType<typeof roofLaid>) =>
    standing.reduce((sum, { row }) => sum + filledCells(row).length, 0);
  const worth = (laid: ReturnType<typeof roofLaid>) => {
    const lifts = laid.standing.reduce((sum, { row }) => sum + row.low.metres, 0);
    return panelsOn(laid) - lifts * LIFT_COSTS;
  };
  const first = roofLaid(work, rooms, ask, kind);
  return otherAsks(work.input, rooms, ask, panelsOn(first))
    .map((other) => roofLaid(work, rooms, other, kind))
    .filter(({ roof }) => roof.shut <= first.roof.shut)
    .reduce((best, each) => (worth(each) > worth(best) ? each : best), first);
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
  const beside = (row: RowDraft) => walkedBeside(row.hold, row.low.metres, work.input.panel);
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
  const gone = new Map<RowStanding, Set<number>>();
  for (const i of way.taken) {
    const { each, cell } = cells[i] as (typeof cells)[number];
    gone.set(each, (gone.get(each) ?? new Set()).add(cell));
  }
  const standing = laid.flatMap((each) => {
    const taken = gone.get(each);
    if (taken === undefined) return [each];
    return rowsWithout(each.row, each.lay, taken, LEAST_PANELS).map((row) => {
      const size = panelSizeOf(kind.spec, row.way) ?? each.lay.size;
      return { ...each, row, lay: rowLayOf(row, size, each.ground) };
    });
  });
  return {
    // What is left of a row has a place of its own.
    standing: rowsSettled(standing, staysOn(ask.stays ?? [], kinds, level.ground)),
    roof: { ...none, noWayUp: way.noWayUp, shut: way.shut.length },
  };
}

/** The layout of the roofs asked for, whole: every panel that fits, and the order they come in. */
export function panelOfferOf(
  work: OfferWork,
  kind: PanelKind,
  asks: readonly RoofAsk[],
): PanelOffer {
  const laid = asks.flatMap((ask) => {
    const rooms = work.roomsFor(ask).find((each) => each.on === ask.on);
    return rooms === undefined ? [] : [roofBest(work, rooms, ask, kind)];
  });
  const standing = laid.flatMap((each) => each.standing);
  const suns = rowSunsOf(standing, work.input.blockers, work.samples, work.planeShare);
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
    roofs: laid.map((each) => each.roof),
  };
}
