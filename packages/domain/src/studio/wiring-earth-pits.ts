import type { EarthRule } from '../format/wiring-facts';
import type { CableEnd } from './cable-ends';
import { addOnGround } from './cable-ground';
import { CABLE_OFF_M, type CableNet } from './cable-net';
import type { CableRow } from './cable-panels';
import { type CableSurfaces, outBy, raised, sidesOf, times } from './cable-surfaces';
import type { CaseKey } from './cables';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { rodsOf } from './panels-safety';
import { between, pointInside } from './roof-shape';
import type { StudioWiring } from './wiring';
import type { EarthFrame, FrameJoints } from './wiring-earth-frames';
import type { CableName } from './wiring-ids';
import { plus } from './wiring-places';
import { EARTHED, type Earthed, type EarthPitStands } from './wiring-shapes';

/** Where each earth pit is dug: in the ground beside the building, near what it earths, or where a person put it. */

/** A pit is dug this far from the wall. */
const OUT_M = 1.2;
/** The places looked at along a side of a roof, and round a design with no roof. */
const LOOK_M = 1;
const ROUND = 8;

/** A case of ours that stands, joined to the net. */
export interface EarthedCase {
  readonly key: CaseKey;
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
  /** The cases that no place was found for, or whose place is gone: their wires are laid nowhere. */
  readonly unplaced: readonly CaseKey[];
  /** The combiners out at the panels. */
  readonly combiners: readonly Pick<EarthedCase, 'key' | 'end' | 'cable'>[];
  /** Where the first string begins: the frames' pit is dug near there. */
  readonly begins: GroundPoint | null;
  /** The points of the net on the ground: a new one sees them. */
  readonly onGround: number[];
  /** How many pits the market asks for, and how long the electrode in each is. */
  readonly rule: Pick<EarthRule, 'pits' | 'electrodeLongM'>;
}

/** The free places in the ground beside the roofs, the nearest first; round it where there is no roof. */
function placesBy(
  { document, surfaces, rule }: Pick<EarthAsk, 'document' | 'surfaces' | 'rule'>,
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
    return plus(near, times({ east: Math.sin(turn), north: Math.cos(turn) }, rule.electrodeLongM));
  });
  return [...beside, ...round]
    .filter((at) => !surfaces.floors.some(({ corners }) => pointInside(at, corners)))
    .sort((a, b) => between(a, near) - between(b, near));
}

export type Pit = EarthPitStands & { readonly node: number };

/**
 * The pits that stand, where a person put them or near what each earths; none for what is not there. Two of
 * ours stand no nearer than their electrodes are long, where there is a place so far.
 */
export function pitsOf(
  { document, net, surfaces, wiring, onGround, rule }: EarthAsk,
  near: Readonly<Record<Earthed, GroundPoint | null>>,
): readonly Pit[] {
  const taken: GroundPoint[] = (wiring.pits ?? []).map(({ at }) => at);
  return EARTHED.filter((of) => near[of] !== null)
    .slice(0, rule.pits)
    .flatMap((of): Pit[] => {
      const by = near[of];
      const mine = wiring.pits?.find((pit) => pit.of === of && pit.box === undefined)?.at;
      const free =
        mine !== undefined || by === null ? [] : placesBy({ document, surfaces, rule }, by);
      const apart = free.find((at) =>
        taken.every((other) => between(at, other) >= rule.electrodeLongM),
      );
      const at = mine ?? apart ?? free[0];
      if (at === undefined) return [];
      if (mine === undefined) taken.push(at);
      const node = addOnGround(net, surfaces, raised(at, CABLE_OFF_M), onGround);
      onGround.push(node);
      return [{ of, at, node }];
    });
}

/** Near what each pit is dug; `null` where the design has nothing for it to earth. */
export function nearWhat(
  { document, net, cases, combiners, begins }: EarthAsk,
  frames: readonly FrameJoints[],
): Readonly<Record<Earthed, GroundPoint | null>> {
  const joint = net.spots[frames.find(({ nodes }) => nodes.length > 0)?.nodes[0] ?? -1];
  const none = frames.length + combiners.length === 0;
  return {
    inverter: cases[0]?.at ?? null,
    panels: none ? null : (begins ?? joint ?? combiners[0]?.end.into.from ?? null),
    lightning: rodsOf(document)[0]?.at ?? null,
  };
}
