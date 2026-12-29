import type { CableEnd } from './cable-ends';
import { addOnGround } from './cable-ground';
import { CABLE_OFF_M, type CableNet, nearestTop } from './cable-net';
import { raised } from './cable-surfaces';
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
  type EarthLost,
  type EarthPart,
  type EarthWire,
  type WiringEarth,
  wayLengthM,
} from './cables';
import type { GroundPoint } from './ground';
import { type RodStands, rodsOf } from './panels-safety';
import { pointInside } from './roof-shape';
import { frameJoints, frameWires, type LedDown, nearestOf, wiresTo } from './wiring-earth-frames';
import { type EarthAsk, type EarthedCase, nearWhat, pitsOf } from './wiring-earth-pits';
import type { CableName } from './wiring-ids';
import type { CableWall, Earthed } from './wiring-shapes';

/**
 * The earthing of a design: a pit for the frames of the panels and the DC boxes, one for the inverters and
 * the AC side, and one for the lightning rods, each in the ground beside the building, near what it earths;
 * every green wire to them; and the wire in the ground that joins them. A person may drag each pit to any
 * other place on the ground.
 */

/** The foot of a rod, joined to the net. */
type RodFoot = Pick<CableEnd, 'node'> & {
  readonly at: GroundPoint;
  readonly into: CableWay | null;
};

/** From the foot of a rod: other cables keep clear of it, and its own wire first goes straight over the roof. */
function rodFoot({ net, surfaces, onGround }: EarthAsk, { on, at }: RodStands): RodFoot | null {
  const floor = surfaces.floors.find(({ id }) => id === on);
  if (floor === undefined) {
    const node = addOnGround(net, surfaces, raised(at, CABLE_OFF_M), onGround);
    // Its pit is dug after it, and has to see it.
    onGround.push(node);
    return { node, at, into: null };
  }
  // Its roof was drawn again, and it stands beside it now: no strip begins in the air.
  if (!pointInside(at, floor.corners)) return null;
  const keeps = floor.keeps.filter((ring) => !pointInside(at, ring));
  const node = nearestTop(net, floor.roof, at, { ...floor, keeps });
  const from = net.spots[node ?? -1];
  if (node === null || from === undefined) return null;
  const to = raised(at, floor.upAt(at) + CABLE_OFF_M);
  return { node, at, into: { from, pieces: [{ to, flat: floor.normalAt(at) }] } };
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

/** The two wires of a combiner, each with the point it ends at: to the two nearest frames, else to a pit. */
function combinerWays(
  net: CableNet,
  { node, into }: CableEnd,
  groupOf: ReadonlyMap<number, number | 'pit'>,
): readonly LedDown[] {
  const first = nearestOf(net, node, (each) => groupOf.has(each));
  if (first === null) return [];
  const taken = groupOf.get(first.node);
  const second = nearestOf(net, node, (each) => groupOf.has(each) && groupOf.get(each) !== taken);
  return [first, second ?? first].map(({ way, node: ends }) => ({
    ...{ way: wayThen(wayTurned(into), way), ends },
  }));
}

/** The wires of one thing; none: it finds no way to a pit. */
interface Laid {
  readonly is: EarthLost;
  readonly part: EarthPart;
  readonly cable?: CableName | null;
  readonly ways: readonly LedDown[];
  readonly insideM?: number;
}

/** Ways that all end at one point of the net. */
const allTo = (ends: number, ways: readonly CableWay[]): readonly LedDown[] =>
  ways.map((way) => ({ way, ends }));

/** The two wires of each case, side by side to its pit. */
function caseWires(net: CableNet, pit: number, cases: readonly EarthedCase[]): readonly Laid[] {
  const tree = cableTreeOf(net, pit);
  return cases.map(({ key, end, insideM, cable }) => {
    const on = wayBack(net, tree, end.node);
    const way = on === null ? null : wayThen(wayTurned(end.into), on);
    const ways = allTo(pit, way === null ? [] : [way, way]);
    return { is: { of: 'case', key }, part: 'boxes', cable, ways, insideM };
  });
}

/** Shorter than this it is no wire: two frames that stand on one leg. */
const TOUCH_M = 0.05;

/** The wires of one thing; `pitAt`: the pit that a point of the net is. */
const wiresOf =
  (pitAt: ReadonlyMap<number, Earthed>) =>
  ({ part, cable = null, ways, insideM = 0 }: Omit<Laid, 'is'>): readonly EarthWire[] =>
    ways.flatMap(({ way: each, ends }) => {
      const way = wayStraight(each);
      const metres = wayLengthM(way) + insideM;
      const to = ends === null ? null : (pitAt.get(ends) ?? null);
      return metres < TOUCH_M ? [] : [{ part, cable, way, metres, to }];
    });

/** The pits of a design, every wire to them, and what finds no way to one. */
export function earthOf(ask: EarthAsk): WiringEarth {
  const { document, net, surfaces, rowOf, cases, combiners, unplaced } = ask;
  const frames = frameJoints(document, { net, surfaces, rowOf }, ask.frames);
  const rods = rodsOf(document);
  const feet = rods.map((rod) => rodFoot(ask, rod));
  const gone = unplaced.map((key): EarthLost => ({ of: 'case', key }));
  const pits = pitsOf(ask, nearWhat(ask, frames));
  const [one, ...others] = pits;
  if (one === undefined) {
    // A market that asks for no pit asks for no wire; else all of it stands without earth.
    if (ask.rule.pits === 0) return { pits: [], wires: [], frames: [], lost: [] };
    const lost: readonly EarthLost[] = [
      ...frames.map((_, nth) => ({ of: 'frame', nth }) as const),
      ...[...combiners, ...cases].map(({ key }) => ({ of: 'case', key }) as const),
      ...gone,
      ...rods.map(({ id }) => ({ of: 'rod', id }) as const),
    ];
    const steel = frames.map(({ ends }) => ({ ends, lost: true }));
    return { pits: [], wires: [], frames: steel, lost };
  }
  // Where the market asks for fewer pits, one takes what has none of its own.
  const pitOf = (of: Earthed): number => (pits.find((pit) => pit.of === of) ?? one).node;
  const [first, second] = [pitOf('panels'), pitOf('inverter')];
  const down = { first, second, rods: pitOf('lightning') };
  const ground = new Map<number, number | 'pit'>([
    ...frames.flatMap(({ nodes }, i) => nodes.map((node) => [node, i] as const)),
    [down.first, 'pit'],
    [down.second, 'pit'],
  ]);
  const { ways: joined, steel } = frameWires(net, frames, down);
  const laid: readonly Laid[] = [
    ...combiners.map(
      ({ key, end, cable }): Laid => ({
        ...{ is: { of: 'case', key }, part: 'boxes', cable },
        ways: combinerWays(net, end, ground),
      }),
    ),
    ...caseWires(net, down.second, cases),
    ...rodWays(net, down.rods, feet).flatMap((ways, i): Laid[] => {
      const id = rods[i]?.id;
      if (id === undefined) return [];
      return [{ is: { of: 'rod', id }, part: 'lightning', ways: allTo(down.rods, ways) }];
    }),
  ];
  // From pit to pit a wire goes round the house, not over it.
  const onRoof = onRoofOf(net);
  const joint = wiresTo(
    net,
    one.node,
    others.map(({ node }) => [node]),
    (a, b) => (onRoof(b) && !onRoof(a) ? UNWELCOME_M : 0),
  ).map(({ way, group }): LedDown => ({ way, ends: others[group]?.node ?? null }));
  return {
    pits: pits.map(({ of, at }) => ({ of, at })),
    wires: [
      { part: 'frames', ways: joined } as const,
      ...laid,
      { part: 'joint', ways: joint } as const,
    ].flatMap(wiresOf(new Map(pits.map(({ node, of }) => [node, of])))),
    frames: steel,
    lost: [
      ...steel.flatMap(({ lost }, nth): EarthLost[] => (lost ? [{ of: 'frame', nth }] : [])),
      ...laid.flatMap(({ is, ways }) => (ways.length === 0 ? [is] : [])),
      ...gone,
    ],
  };
}
