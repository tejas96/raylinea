import type { BuildAsk } from './drawing-boxes';
import {
  type HeightSaid,
  houseHeights,
  type RodUp,
  roofNamed,
  thingsHigh,
} from './drawing-house-heights';
import { type Thing, thingsOf } from './drawing-things';
import { placeKey } from './drawing-ways';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';
import type { RodStands } from './panels-safety';
import { roofPlaceOf } from './roof-kind';
import type { ModelPoint } from './roof-scene';

/** What the LA drawing shows: each LA with its heights and its strips, and what is higher than it. */

export interface RodSeen extends RodUp {
  /** The name of its roof; `null` on the ground. */
  readonly roof: string | null;
  /** How many ways its strips have to the pit: two strips in one trench are one way. */
  readonly ways: number;
}

export interface LightningSeen {
  readonly rods: readonly RodSeen[];
  readonly ways: readonly (readonly ModelPoint[])[];
  readonly pits: readonly GroundPoint[];
  /** The number of the pit that the strips go to; `null` with none. */
  readonly pit: number | null;
  /** All that stands on the roofs but the LAs. */
  readonly things: readonly Thing[];
  readonly heights: readonly HeightSaid[];
  /** So many heights of roofs that the side view has no room for. */
  readonly left: number;
  /** What stands higher than every LA, the highest first: also what no picture here shows, such as a tree. */
  readonly over: readonly string[];
}

/** A strip begins this near its LA. */
const AT_M = 0.5;
const SAME_M = 0.005;

const wayKey = (way: readonly ModelPoint[]): string => way.map(placeKey).join(' ');

/** All that the LA drawing shows; `null`: the design has no LA. */
export function lightningSeen(ask: BuildAsk, words: DrawingWords): LightningSeen | null {
  const { plan, places, wired } = ask;
  const { document } = plan;
  const house = houseHeights(plan, words);
  if (house.rods.length === 0) return null;
  const { wires, pits } = wired.cables.earth;
  const ways = wires.flatMap(({ part, way }) => (part === 'lightning' ? [places.pathOf(way)] : []));
  const starts =
    ({ at }: RodStands) =>
    (path: readonly ModelPoint[]) =>
      [path[0], path.at(-1)].some(
        (end) => end && Math.hypot(end.east - at.east, end.north - at.north) < AT_M,
      );
  const rods = house.rods.map((rod): RodSeen => {
    const roof = rod.on === null ? -1 : roofPlaceOf(document, rod.on);
    return {
      ...rod,
      roof: roof === -1 ? null : roofNamed(document, roof, words),
      ways: new Set(ways.filter(starts(rod)).map(wayKey)).size,
    };
  });
  const ids = new Set(rods.map(({ id }) => id));
  const all = thingsOf(document, words).filter(({ id }) => !ids.has(id));
  const topM = Math.max(...rods.map((rod) => rod.topM));
  const { things, parts, panels, roofs, listed, left } = house;
  const pit = pits.findIndex(({ of }) => of === 'lightning');
  return {
    ...{ rods, ways, things, left },
    pits: pits.map(({ at }) => places.placeOf({ ...at, up: 0 })),
    pit: pits.length === 0 ? null : Math.max(0, pit) + 1,
    heights: listed,
    over: [...thingsHigh(plan, all), ...parts, ...panels, ...roofs]
      .filter(({ upM }) => upM > topM + SAME_M)
      .sort((a, b) => b.upM - a.upM)
      .map(({ says }) => says),
  };
}
