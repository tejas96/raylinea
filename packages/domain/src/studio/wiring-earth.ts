import { type CableEnd, cableEndOf } from './cable-ends';
import { addOnGround, cableNetOf } from './cable-ground';
import { CABLE_OFF_M, type CableNet, nearestTop } from './cable-net';
import { type CableSurfaces, floorUnder, outBy, raised, times } from './cable-surfaces';
import { cableTreeOf, wayBack, wayStraight, wayThen, wayTurned } from './cable-tree';
import type { CableWay, WiringCables } from './cables';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { rodsOf } from './panels-safety';
import { between, pointInside } from './roof-shape';
import type { StudioWiring } from './wiring';
import { plus } from './wiring-places';
import { EARTHED, type Earthed, type EarthPitStands } from './wiring-shapes';
import { SMALL_CASE, standSizeOf } from './wiring-stand-size';

/**
 * The earth pits of a design (`T-M05-006`, `E27`): one for the panels and their frames, one for the inverters
 * and one for the lightning rod, each in the ground beside the building, near what it earths, with its green
 * wire. A person may drag each to any other place on the ground.
 */

/** A pit is dug this far from the wall, and two never stand nearer than their rods are long. */
const OUT_M = 1.2;
const APART_M = 3;
/** The places looked at along a wall, and round a design with no wall. */
const LOOK_M = 1;
const ROUND = 8;

/** What a pit earths, joined to the net: the point its wire starts from. */
type Start = Pick<CableEnd, 'node'> & { readonly into: CableWay | null; readonly at: GroundPoint };

/** The point of a roof nearest to a place on it. */
function onRoof(net: CableNet, roof: number, at: GroundPoint): Start | null {
  const node = nearestTop(net, roof, at);
  return node === null ? null : { node, into: null, at };
}

/** The same for what stands on the highest roof there. */
function onTop(net: CableNet, surfaces: CableSurfaces, at: GroundPoint): Start | null {
  const floor = floorUnder(surfaces, at);
  return floor === null ? null : onRoof(net, floor.roof, at);
}

/** From the foot of a rod: other cables keep clear of it, so its own wire first goes straight over the roof. */
function onRod(net: CableNet, surfaces: CableSurfaces, at: GroundPoint): Start | null {
  const floor = floorUnder(surfaces, at);
  const start = floor === null ? null : onRoof(net, floor.roof, at);
  const from = net.spots[start?.node ?? -1];
  if (floor === null || start === null || from === undefined) return start;
  const to = raised(at, floor.upAt(at) + CABLE_OFF_M);
  return { ...start, into: { from, pieces: [{ to, flat: floor.normalAt(at) }] } };
}

/** Where each wire begins: the first inverter, the first string's first panel, the rod or the highest corner. */
function startsOf(
  { document, wiring, surfaces, cables }: EarthAsk,
  net: CableNet,
  onGround: number[],
): Readonly<Record<Earthed, Start | null>> {
  const [box] = wiring.boxes;
  const spec = wiring.models.find(({ id }) => id === box?.model)?.spec;
  const size = spec === undefined ? SMALL_CASE : standSizeOf(spec);
  const end = box === undefined ? null : cableEndOf(net, surfaces, box.place, size, onGround);
  const inverter = end === null || box === undefined ? null : { ...end, at: box.place.at };
  const panel = cables?.strings[0]?.ends[0]?.from ?? null;
  const [rod] = rodsOf(document);
  const [top] = [...surfaces.floors].sort((a, b) => b.topM - a.topM);
  const [corner] = top?.corners ?? [];
  const highest = top === undefined || corner === undefined ? null : onRoof(net, top.roof, corner);
  const rodEnd = rod === undefined ? null : onRod(net, surfaces, rod);
  return {
    inverter,
    panels: panel === null ? inverter : (onTop(net, surfaces, panel) ?? inverter),
    lightning: rodEnd ?? highest ?? inverter,
  };
}

/** The free places in the ground beside the walls, the nearest first; round it where there is no wall. */
function placesBy(surfaces: CableSurfaces, near: GroundPoint): readonly GroundPoint[] {
  const beside = surfaces.walls.flatMap(({ from, along, out, lengthM }) =>
    Array.from({ length: Math.floor(lengthM / LOOK_M) }, (_, i) =>
      outBy(plus(from, times(along, (i + 0.5) * LOOK_M)), out, OUT_M),
    ),
  );
  const round = Array.from({ length: ROUND }, (_, i) => {
    const turn = (i / ROUND) * 2 * Math.PI;
    return plus(near, times({ east: Math.sin(turn), north: Math.cos(turn) }, APART_M));
  });
  return [...beside, ...round]
    .filter((at) => !surfaces.floors.some(({ corners }) => pointInside(at, corners)))
    .sort((a, b) => between(a, near) - between(b, near));
}

export interface EarthAsk {
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly surfaces: CableSurfaces;
  readonly cables: WiringCables | null;
  /** How many the market asks for. */
  readonly count: number;
}

/** The pits of a design with their wires, in the order they are said: the panels' first. */
export function earthPitsOf(ask: EarthAsk): readonly EarthPitStands[] {
  const { wiring, surfaces, count } = ask;
  const net = cableNetOf(surfaces);
  const onGround: number[] = [];
  const starts = startsOf(ask, net, onGround);
  const taken: GroundPoint[] = (wiring.pits ?? []).map(({ at }) => at);
  const placed = EARTHED.slice(0, count).flatMap((of) => {
    const start = starts[of];
    if (start === null) return [];
    const i = (wiring.pits ?? []).findIndex((pit) => pit.of === of && pit.box === undefined);
    const mine = wiring.pits?.[i]?.at;
    const near = placesBy(surfaces, start.at);
    const at =
      mine ??
      near.find((spot) => taken.every((other) => between(spot, other) >= APART_M)) ??
      near[0];
    if (at === undefined) return [];
    if (mine === undefined) taken.push(at);
    const node = addOnGround(net, surfaces, raised(at, CABLE_OFF_M), onGround);
    onGround.push(node);
    return [{ of, kept: i < 0 ? null : i, at, node, start }];
  });
  const pits = placed.map(({ node, start, ...pit }): EarthPitStands => {
    const on = wayBack(net, cableTreeOf(net, node, { until: start.node }), start.node);
    if (on === null) return { ...pit, way: null };
    const from = start.into;
    return { ...pit, way: wayStraight(from === null ? on : wayThen(wayTurned(from), on)) };
  });
  return [...pits].sort((a, b) => SAID.indexOf(a.of) - SAID.indexOf(b.of));
}
const SAID: readonly Earthed[] = ['panels', 'inverter', 'lightning'];
