import type { CableEnd } from './cable-ends';
import { addOnGround } from './cable-ground';
import { CABLE_OFF_M, type CableNet, nearestTop } from './cable-net';
import type { CableRow } from './cable-panels';
import { type CableSurfaces, floorUnder, outBy, raised, sidesOf, times } from './cable-surfaces';
import {
  type CableTree,
  cableTreeOf,
  wayBack,
  wayStraight,
  wayThen,
  wayTurned,
} from './cable-tree';
import {
  type CableWay,
  type EarthPart,
  type EarthWire,
  type WiringEarth,
  wayLengthM,
} from './cables';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { rodsOf } from './panels-safety';
import { between, pointInside } from './roof-shape';
import type { StudioWiring } from './wiring';
import {
  type EarthFrame,
  type FrameJoints,
  frameJoints,
  frameWires,
  nearestOf,
  wiresTo,
} from './wiring-earth-frames';
import type { CableName } from './wiring-ids';
import { plus } from './wiring-places';
import { type CableWall, EARTHED, type Earthed, type EarthPitStands } from './wiring-shapes';

/**
 * The earthing of a design: a pit for the frames of the panels and the DC boxes, one for the inverters and
 * the AC side, and one for the lightning rods, each in the ground beside the building, near what it earths;
 * every green wire to them; and the wire in the ground that joins them. A person may drag each pit to any
 * other place on the ground.
 */

/** A pit is dug this far from the wall, and two never stand nearer than their rods are long. */
const OUT_M = 1.2;
const APART_M = 3;
/** The places looked at along a side of a roof, and round a design with no roof. */
const LOOK_M = 1;
const ROUND = 8;

/** A case of ours that stands, joined to the net. */
export interface EarthedCase {
  readonly at: GroundPoint;
  readonly end: CableEnd;
  /** Metres of its wire inside its room. */
  readonly insideM: number;
  /** The cable whose size its wire follows: the one that leaves it, or its inverter; `null` where none of ours does. */
  readonly cable: CableName | null;
}

export interface EarthAsk {
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly net: CableNet;
  readonly surfaces: CableSurfaces;
  readonly rowOf: (id: string) => CableRow | null;
  /** The frames the Structure step made. */
  readonly frames: readonly EarthFrame[];
  /** The inverters with their DCDBs, the batteries, and the boards and cases of the AC side. */
  readonly cases: readonly EarthedCase[];
  /** The DCDBs that no place was found for: their wires are laid nowhere. */
  readonly unplaced: number;
  /** The combiners out at the panels. */
  readonly combiners: readonly { readonly end: CableEnd; readonly cable: CableName }[];
  /** Where the first string begins: the frames' pit is dug near there. */
  readonly begins: GroundPoint | null;
  /** The points of the net on the ground: a new one sees them. */
  readonly onGround: number[];
  /** How many pits the market asks for. */
  readonly count: number;
}

/** The foot of a rod, joined to the net. */
type RodFoot = Pick<CableEnd, 'node'> & {
  readonly at: GroundPoint;
  readonly into: CableWay | null;
};

/** From the foot of a rod: other cables keep clear of it, and its own wire first goes straight over the roof. */
function rodFoot({ net, surfaces, onGround }: EarthAsk, at: GroundPoint): RodFoot | null {
  const floor = floorUnder(surfaces, at);
  if (floor === null) {
    const node = addOnGround(net, surfaces, raised(at, CABLE_OFF_M), onGround);
    return { node, at, into: null };
  }
  const keeps = floor.keeps.filter((ring) => !pointInside(at, ring));
  const node = nearestTop(net, floor.roof, at, { ...floor, keeps });
  const from = net.spots[node ?? -1];
  if (node === null || from === undefined) return null;
  const to = raised(at, floor.upAt(at) + CABLE_OFF_M);
  return { node, at, into: { from, pieces: [{ to, flat: floor.normalAt(at) }] } };
}

/** The free places in the ground beside the roofs, the nearest first; round it where there is no roof. */
function placesBy(
  { document, surfaces }: Pick<EarthAsk, 'document' | 'surfaces'>,
  near: GroundPoint,
): readonly GroundPoint[] {
  // Its sides, and not its walls: a shed on posts has none.
  const sides = surfaces.floors.flatMap(({ roof }) => sidesOf(document, roof));
  const beside = sides.flatMap(({ from, along, out, lengthM }) =>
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

type Pit = EarthPitStands & { readonly node: number };

/** The pits that stand, where a person put them or near what each earths; none for what is not there. */
function pitsOf(
  { document, net, surfaces, wiring, onGround, count }: EarthAsk,
  near: Readonly<Record<Earthed, GroundPoint | null>>,
): readonly Pit[] {
  const taken: GroundPoint[] = (wiring.pits ?? []).map(({ at }) => at);
  return EARTHED.filter((of) => near[of] !== null)
    .slice(0, count)
    .flatMap((of): Pit[] => {
      const by = near[of];
      const mine = wiring.pits?.find((pit) => pit.of === of && pit.box === undefined)?.at;
      const free = mine !== undefined || by === null ? [] : placesBy({ document, surfaces }, by);
      const apart = free.find((at) => taken.every((other) => between(at, other) >= APART_M));
      const at = mine ?? apart ?? free[0];
      if (at === undefined) return [];
      if (mine === undefined) taken.push(at);
      const node = addOnGround(net, surfaces, raised(at, CABLE_OFF_M), onGround);
      onGround.push(node);
      return [{ of, at, node }];
    });
}

/** A step no wire should take counts so much more: it goes there only where there is no other way. */
const UNWELCOME_M = 1000;

/** Whether a point of the net lies on a roof. */
function onRoofOf({ tops }: CableNet): (node: number) => boolean {
  const all = [...tops.values()];
  return (node) => all.some(({ first, end }) => node >= first && node < end);
}

/** Two ways from each rod to its pit, the second over another edge where there is one; none where there is no way. */
function rodWays(
  net: CableNet,
  pit: number,
  feet: readonly (RodFoot | null)[],
): readonly (readonly CableWay[])[] {
  if (feet.length === 0) return [];
  const wallAt = new Map(net.high.map(({ node, wall }) => [node, wall]));
  const onRoof = onRoofOf(net);
  const shortest = cableTreeOf(net, pit);
  /** The wall a way from a point comes down on. */
  const wallFrom = (node: number) => {
    let at = node;
    while (at >= 0 && !wallAt.has(at)) at = shortest.back[at] ?? -1;
    return wallAt.get(at);
  };
  const others = new Map<CableWall, CableTree>();
  const otherThan = (wall: CableWall | undefined): CableTree => {
    if (wall === undefined) return shortest;
    const over = (a: number, b: number) => wallAt.get(a) === wall && onRoof(b);
    const more = (a: number, b: number) => (over(a, b) || over(b, a) ? UNWELCOME_M : 0);
    const tree = others.get(wall) ?? cableTreeOf(net, pit, { more });
    others.set(wall, tree);
    return tree;
  };
  return feet.map((foot) => {
    if (foot === null) return [];
    return [shortest, otherThan(wallFrom(foot.node))].flatMap((tree) => {
      const on = wayBack(net, tree, foot.node);
      if (on === null) return [];
      return [foot.into === null ? on : wayThen(wayTurned(foot.into), on)];
    });
  });
}

/** The two wires of a combiner: to the two nearest frames, else to a pit. */
function combinerWays(
  net: CableNet,
  { node, into }: CableEnd,
  groupOf: ReadonlyMap<number, number | 'pit'>,
): readonly CableWay[] {
  const first = nearestOf(net, node, (each) => groupOf.has(each));
  if (first === null) return [];
  const taken = groupOf.get(first.node);
  const second = nearestOf(net, node, (each) => groupOf.has(each) && groupOf.get(each) !== taken);
  return [first, second ?? first].map(({ way }) => wayThen(wayTurned(into), way));
}

/** The wires of one thing; none: it finds no way to a pit. */
interface Laid {
  readonly part: EarthPart;
  readonly cable?: CableName | null;
  readonly ways: readonly CableWay[];
  readonly insideM?: number;
}

/** The two wires of each case, side by side to its pit. */
function caseWires(net: CableNet, pit: number, cases: readonly EarthedCase[]): readonly Laid[] {
  const tree = cableTreeOf(net, pit);
  return cases.map(({ end, insideM, cable }) => {
    const on = wayBack(net, tree, end.node);
    const way = on === null ? null : wayThen(wayTurned(end.into), on);
    return { part: 'boxes', cable, ways: way === null ? [] : [way, way], insideM };
  });
}

/** Shorter than this it is no wire: two frames that stand on one leg. */
const TOUCH_M = 0.05;

function wiresOf({ part, cable = null, ways, insideM = 0 }: Laid): readonly EarthWire[] {
  return ways.flatMap((each) => {
    const way = wayStraight(each);
    const metres = wayLengthM(way) + insideM;
    return metres < TOUCH_M ? [] : [{ part, cable, way, metres }];
  });
}

/** Near what each pit is dug; `null` where the design has nothing for it to earth. */
function nearWhat(
  { document, net, cases, combiners, begins }: EarthAsk,
  frames: readonly FrameJoints[],
): Readonly<Record<Earthed, GroundPoint | null>> {
  const joint = net.spots[frames.find((nodes) => nodes.length > 0)?.[0] ?? -1];
  const none = frames.length + combiners.length === 0;
  return {
    inverter: cases[0]?.at ?? null,
    panels: none ? null : (begins ?? joint ?? combiners[0]?.end.into.from ?? null),
    lightning: rodsOf(document)[0] ?? null,
  };
}

/** The pits of a design, every wire to them, and how many things find no way to one. */
export function earthOf(ask: EarthAsk): WiringEarth {
  const { document, net, surfaces, rowOf, cases, combiners, unplaced } = ask;
  const frames = frameJoints(document, { net, surfaces, rowOf }, ask.frames);
  const rods = rodsOf(document).map((at) => rodFoot(ask, at));
  const pits = pitsOf(ask, nearWhat(ask, frames));
  const [one, ...others] = pits;
  if (one === undefined) {
    // A market that asks for no pit asks for no wire; else all of it stands without earth.
    const all = frames.length + combiners.length + cases.length + rods.length + unplaced;
    return { pits: [], wires: [], lost: ask.count === 0 ? 0 : all };
  }
  // Where the market asks for fewer pits, one takes what has none of its own.
  const pitOf = (of: Earthed): number => (pits.find((pit) => pit.of === of) ?? one).node;
  const down = { first: pitOf('panels'), second: pitOf('inverter') };
  const ground = new Map<number, number | 'pit'>([
    ...frames.flatMap((nodes, i) => nodes.map((node) => [node, i] as const)),
    [down.first, 'pit'],
    [down.second, 'pit'],
  ]);
  const joined = frameWires(net, frames, down);
  const laid: readonly Laid[] = [
    ...combiners.map(
      ({ end, cable }): Laid => ({ part: 'boxes', cable, ways: combinerWays(net, end, ground) }),
    ),
    ...caseWires(net, down.second, cases),
    ...rodWays(net, pitOf('lightning'), rods).map((ways): Laid => ({ part: 'lightning', ways })),
  ];
  // From pit to pit a wire goes round the house, not over it.
  const onRoof = onRoofOf(net);
  const joint = wiresTo(
    net,
    one.node,
    others.map(({ node }) => [node]),
    (a, b) => (onRoof(b) && !onRoof(a) ? UNWELCOME_M : 0),
  ).map(({ way }) => way);
  return {
    pits: pits.map(({ of, at }) => ({ of, at })),
    wires: [
      { part: 'frames', ways: joined.ways } as const,
      ...laid,
      { part: 'joint', ways: joint } as const,
    ].flatMap(wiresOf),
    lost: joined.lost + laid.filter(({ ways }) => ways.length === 0).length + unplaced,
  };
}
