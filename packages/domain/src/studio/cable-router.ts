import { type CableEnd, cableEndOf } from './cable-ends';
import { goalByNodes, goalOf } from './cable-goals';
import { cableNetOf } from './cable-ground';
import type { CableNet } from './cable-net';
import { type CableLegs, cableRowsOf } from './cable-panels';
import { bendsOf, cablesOnBox, type Routing, stringEnds } from './cable-strings';
import { cableSurfacesOf } from './cable-surfaces';
import { cableTreeOf, wayStraight, wayThen, wayTurned } from './cable-tree';
import {
  type CableWay,
  type CompanyCase,
  type GridCable,
  type GridStands,
  type StringCable,
  type WiringCables,
  wayLengthM,
} from './cables';
import type { StudioDocument } from './document';
import type { RoofScene } from './roof-scene';
import { endsOnBox, type StudioWiring, type WirePlace } from './wiring';
import { gridStandsOf } from './wiring-board-stands';
import { boardsOf } from './wiring-boards';
import type { BoxId, StringId } from './wiring-ids';
import { cablesOfBox } from './wiring-lanes';
import { SMALL_CASE, standSizeOf } from './wiring-stand-size';

/**
 * Every cable of a wiring (`T-M05-006`): from each string's two ends to its inverter, from each inverter to its
 * AC board, and on to the meter. A cable runs over what is there: under the panels, down a leg, over the
 * roof's floor and its parapet, down the wall, and in the ground.
 */

export interface CablesAsk {
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly scene: RoofScene;
  readonly legs: CableLegs;
  /** What the power company asks for on the last way. */
  readonly company: readonly CompanyCase[];
}

/**
 * One way from the first of some ends to the last, through all between; `null` where one finds no way. A
 * person bends its first part: the cases of the power company stand beside where it ends.
 */
function wayThrough(
  net: CableNet,
  stops: readonly CableEnd[],
  bent: readonly number[],
): CableWay | null {
  const parts: CableWay[] = [];
  for (const [i, to] of stops.entries()) {
    const from = stops[i - 1];
    if (from === undefined) continue;
    const goal = goalOf(net, cableTreeOf(net, to.node));
    const on = goalByNodes(net, i === 1 ? bent : [], goal).wayFrom(from.node);
    if (on === null) return null;
    parts.push(wayThen(wayThen(wayTurned(from.into), on), to.into));
  }
  return parts.length === 0 ? null : wayStraight(parts.reduce(wayThen));
}

/** The grid's side: each box to its AC board, the boards to the main one, and the last way to the meter. */
function gridCables(
  { net }: Routing,
  wiring: StudioWiring,
  stands: GridStands,
  ends: {
    readonly boxes: ReadonlyMap<BoxId, CableEnd>;
    readonly put: (place: WirePlace) => CableEnd | null;
  },
  bends: ReadonlyMap<string, readonly number[]>,
): { readonly grid: readonly GridCable[]; readonly gridLost: boolean } {
  const groups = boardsOf(wiring.boxes).map((boxes) => boxes.map(({ id }) => id));
  const boards = groups.map((_, i) => {
    const place = stands.boards[i];
    return place === undefined ? null : ends.put(place);
  });
  const main = stands.main === null ? null : ends.put(stands.main);
  const meter = stands.meter === null ? null : ends.put(stands.meter);
  const inside = new Map(wiring.boxes.map(({ id, place }) => [id, metresInside(place)]));
  const made: GridCable[] = [];
  let gridLost = false;
  const run = (
    goes: GridCable['goes'],
    boxes: readonly BoxId[],
    /** From the first to the last, through what stands between. */
    stops: readonly (CableEnd | null | undefined)[],
    name: string,
  ) => {
    if (!stops.every((end) => end != null)) return;
    const way = wayThrough(net, stops, bends.get(name) ?? []);
    if (way === null) {
      gridLost = true;
      return;
    }
    const [first] = boxes;
    const inM = goes === 'to_board' && first !== undefined ? (inside.get(first) ?? 0) : 0;
    made.push({ goes, boxes, way, metres: wayLengthM(way) + inM });
  };
  for (const [i, group] of groups.entries()) {
    for (const id of group) run('to_board', [id], [ends.boxes.get(id), boards[i]], `box:${id}`);
    if (main !== null) run('to_main', group, [boards[i], main], `board:${group[0]}`);
  }
  const all = wiring.boxes.map(({ id }) => id);
  const through = stands.company.flatMap(({ kind, place }) =>
    kind === 'controller' ? [] : (ends.put(place) ?? []),
  );
  run('to_meter', all, [main ?? boards[0], ...through, meter], 'meter');
  return { grid: made, gridLost };
}

/** Metres of cable a person says there are inside the room an inverter stands in: not drawn, but bought. */
const metresInside = (place: WirePlace): number =>
  place.on === 'inside' ? (place.insideM ?? 0) : 0;

/** A string's cable with the metres inside the room of its inverter: both its wires go through it. */
const withRoom = (cable: StringCable, inM: number): StringCable => ({
  ...cable,
  metres: cable.metres + 2 * inM,
  longestM: cable.longestM + inM,
});

/** The cables from the panels to the inverters, and the strings that no way leads from. */
function stringCables(
  routing: Routing,
  { boxes, strings }: Pick<StudioWiring, 'boxes' | 'strings'>,
  endOf: ReadonlyMap<BoxId, CableEnd>,
  bends: Parameters<typeof cablesOnBox>[2]['bends'],
): Pick<WiringCables, 'strings' | 'lost'> {
  const ends = stringEnds(routing, strings);
  const made = new Map<StringId, StringCable | null>();
  for (const { id, place } of boxes) {
    const end = endOf.get(id);
    const own = ends.filter(({ string }) => string.to.box === id);
    if (end === undefined || own.length === 0) continue;
    const inM = metresInside(place);
    const tree = cableTreeOf(routing.net, end.node);
    for (const [string, cable] of cablesOnBox(routing, own, { end, tree, bends })) {
      made.set(string, cable === null ? null : withRoom(cable, inM));
    }
  }
  return {
    strings: ends.flatMap(({ string }) => made.get(string.id) ?? []),
    lost: ends.flatMap(({ string }) => (made.get(string.id) == null ? [string.id] : [])),
  };
}

/** The cables of a wiring over the surfaces of its design. */
export function wiringCablesOf(ask: CablesAsk): WiringCables {
  const { document, wiring, scene, legs, company } = ask;
  const surfaces = cableSurfacesOf(document, scene);
  const net = cableNetOf(surfaces);
  const routing: Routing = { net, surfaces, rowOf: cableRowsOf(document, scene, net, legs) };
  const onGround: number[] = [];
  const models = new Map(wiring.models.map(({ id, spec }) => [id, spec]));
  const boxes = new Map<BoxId, CableEnd>();
  for (const { id, model, place } of wiring.boxes) {
    const spec = models.get(model);
    const size = spec === undefined ? SMALL_CASE : standSizeOf(spec);
    const strings = wiring.strings.filter(({ to }) => endsOnBox(to) && to.box === id).length;
    const end = cableEndOf(net, surfaces, place, size, onGround, cablesOfBox(strings));
    if (end !== null) boxes.set(id, end);
  }
  const put = new Map<WirePlace, CableEnd | null>();
  const stands = gridStandsOf(wiring, surfaces, company);
  const cases = stands.company.map(({ place }) => place);
  for (const place of [...stands.boards, stands.main, ...cases, stands.meter]) {
    if (place !== null) put.set(place, cableEndOf(net, surfaces, place, SMALL_CASE, onGround));
  }
  const bends = bendsOf(routing, wiring, onGround);
  return {
    // Every point stands now: each search sees them all.
    ...stringCables(routing, wiring, boxes, bends),
    ...gridCables(
      routing,
      wiring,
      stands,
      { boxes, put: (place) => put.get(place) ?? null },
      bends,
    ),
    stands,
  };
}
