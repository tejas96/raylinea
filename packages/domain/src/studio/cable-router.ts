import { type CableEnd, cableEndOf } from './cable-ends';
import { goalByNodes, goalOf } from './cable-goals';
import { cableNetOf } from './cable-ground';
import { type CableLegs, cableRowsOf } from './cable-panels';
import { bendsOf, cablesOnBox, type Routing, stringEnds } from './cable-strings';
import { cableSurfacesOf } from './cable-surfaces';
import { cableTreeOf, wayStraight, wayThen, wayTurned } from './cable-tree';
import {
  type GridCable,
  type GridStands,
  type StringCable,
  type WiringCables,
  wayLengthM,
} from './cables';
import type { StudioDocument } from './document';
import type { RoofScene } from './roof-scene';
import type { StudioWiring, WirePlace } from './wiring';
import { gridStandsOf } from './wiring-board-stands';
import { boardsOf } from './wiring-boards';
import type { BoxId, StringId } from './wiring-ids';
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
): readonly GridCable[] {
  const groups = boardsOf(wiring.boxes).map((boxes) => boxes.map(({ id }) => id));
  const boards = groups.map((_, i) => {
    const place = stands.boards[i];
    return place === undefined ? null : ends.put(place);
  });
  const main = stands.main === null ? null : ends.put(stands.main);
  const meter = stands.meter === null ? null : ends.put(stands.meter);
  const made: GridCable[] = [];
  const run = (
    goes: GridCable['goes'],
    boxes: readonly BoxId[],
    from: CableEnd | null | undefined,
    to: CableEnd | null | undefined,
    name: string,
  ) => {
    if (from == null || to == null) return;
    const goal = goalByNodes(net, bends.get(name) ?? [], goalOf(net, cableTreeOf(net, to.node)));
    const on = goal.wayFrom(from.node);
    if (on === null) return;
    const way = wayStraight(wayThen(wayThen(wayTurned(from.into), on), to.into));
    made.push({ goes, boxes, way, metres: wayLengthM(way) });
  };
  for (const [i, group] of groups.entries()) {
    for (const id of group) run('to_board', [id], ends.boxes.get(id), boards[i], `box:${id}`);
    if (main !== null) run('to_main', group, boards[i], main, `board:${group[0]}`);
  }
  const all = wiring.boxes.map(({ id }) => id);
  run('to_meter', all, main ?? boards[0], meter, 'meter');
  return made;
}

/** The cables of a wiring over the surfaces of its design. */
export function wiringCablesOf(ask: CablesAsk): WiringCables {
  const { document, wiring, scene, legs } = ask;
  const surfaces = cableSurfacesOf(document, scene);
  const net = cableNetOf(surfaces);
  const routing: Routing = { net, surfaces, rowOf: cableRowsOf(document, scene, net, legs) };
  const onGround: number[] = [];
  const models = new Map(wiring.models.map(({ id, spec }) => [id, spec]));
  const boxes = new Map<BoxId, CableEnd>();
  for (const { id, model, place } of wiring.boxes) {
    const spec = models.get(model);
    const size = spec === undefined ? SMALL_CASE : standSizeOf(spec);
    const end = cableEndOf(net, surfaces, place, size, onGround);
    if (end !== null) boxes.set(id, end);
  }
  const put = new Map<WirePlace, CableEnd | null>();
  const stands = gridStandsOf(wiring, surfaces);
  for (const place of [...stands.boards, stands.main, stands.meter]) {
    if (place !== null) put.set(place, cableEndOf(net, surfaces, place, SMALL_CASE, onGround));
  }
  const bends = bendsOf(routing, wiring, onGround);
  // Every point stands now: each search sees them all.
  const ends = stringEnds(routing, wiring.strings);
  const made = new Map<StringId, StringCable | null>();
  for (const [id, end] of boxes) {
    const own = ends.filter(({ string }) => string.to.box === id);
    if (own.length === 0) continue;
    const tree = cableTreeOf(net, end.node);
    for (const [string, cable] of cablesOnBox(routing, own, { end, tree, bends })) {
      made.set(string, cable);
    }
  }
  return {
    strings: ends.flatMap(({ string }) => made.get(string.id) ?? []),
    grid: gridCables(
      routing,
      wiring,
      stands,
      { boxes, put: (place) => put.get(place) ?? null },
      bends,
    ),
    stands,
    lost: ends.flatMap(({ string }) => (made.get(string.id) == null ? [string.id] : [])),
  };
}
