import type { CableFloor, CableSurfaces } from './cable-surfaces';
import { dot, times } from './cable-surfaces';
import { type BoxStands, lowOf } from './drawing-boxes';
import type { CableMarked } from './drawing-electric';
import type { WiringPlaces } from './drawing-read';
import type { GroundPoint } from './ground';
import type { ModelPoint } from './roof-scene';
import type { WirePlace } from './wiring';
import type { CableName } from './wiring-ids';
import type { WiredAsk } from './wiring-parts';
import { minus, plus } from './wiring-places';
import type { CableWall } from './wiring-shapes';
import { floorOfHung, rightAlong, wallFaceDeg } from './wiring-wall-spots';

/** The walls that carry the boxes of a wiring, each as a person sees it who stands before it. */

/** Metres to the right from the left end of the wall, and up from the floor before it. */
export type WallAt = readonly [right: number, up: number];

export interface WallBox {
  readonly box: BoxStands;
  readonly middleM: number;
  /** Its under side over the floor below it. */
  readonly lowM: number;
  /** The same as the picture shows it: over the floor below the first box. */
  readonly upM: number;
}

export type WallCableKind = 'dc' | 'ac' | 'earth';
export interface WallCable {
  readonly kind: WallCableKind;
  /** Its number after the W; `null` for an earth wire. */
  readonly mark: number | null;
  /** Each stretch of it that lies on this wall. */
  readonly lines: readonly (readonly WallAt[])[];
}

export type WallBoxes = readonly [WallBox, ...WallBox[]];

/** A stretch of a wall with boxes on it. */
export interface WallSeen {
  /** The way a person looks who stands before it, on the compass. */
  readonly lookDeg: number;
  /** They stand in the room behind it. */
  readonly inside: boolean;
  /** The roof that the wall stands over, outside; `null`: the ground. */
  readonly floor: CableFloor | null;
  /** That floor from left to right, from its height below the first box: a sloped roof goes up or down there. */
  readonly floorLine: readonly WallAt[];
  readonly longM: number;
  /** From the floor below the first box to the top of the wall. */
  readonly highM: number;
  /** What of it is shown, from its left end. */
  readonly from: number;
  readonly to: number;
  /** From left to right. */
  readonly boxes: WallBoxes;
  readonly cables: readonly WallCable[];
}

interface Line {
  readonly kind: WallCableKind;
  readonly mark: number | null;
  readonly points: readonly ModelPoint[];
}

/** Every cable that may lie on a wall, with its way where the drawings read the design. */
export function cableLines(
  { cables }: Pick<WiredAsk, 'cables'>,
  marked: readonly CableMarked[],
  pathOf: WiringPlaces['pathOf'],
): readonly Line[] {
  const markOf = new Map(marked.flatMap(({ cable, mark }) => (cable ? [[cable, mark]] : [])));
  const line = (
    kind: WallCableKind,
    cable: CableName | null,
    way: Parameters<typeof pathOf>[0],
  ): Line => ({
    ...{ kind, points: pathOf(way) },
    mark: cable === null ? null : (markOf.get(cable) ?? null),
  });
  return [
    ...cables.strings.flatMap(({ string, box, ends }) =>
      ends.map((way) => line(box === null ? 'ac' : 'dc', `string:${string}`, way)),
    ),
    ...cables.combiners.map(({ box, nth, way }) => line('dc', `combiner:${box}:${nth}`, way)),
    ...cables.batteries.map(({ box, way }) => line('dc', `battery:${box}`, way)),
    ...cables.grid.map(({ cable, way }) => line('ac', cable, way)),
    ...cables.earth.wires.map(({ way }) => line('earth', null, way)),
  ];
}

/** A cable this near the front of a wall lies on it, or on what hangs there. */
const ON_WALL_M = 0.45;
const BEHIND_M = 0.1;
/** A stretch shorter than this on the wall goes straight out of it. */
const SHORT_M = 0.02;

/** A wall with its own way of measuring. */
interface Seen {
  readonly at: (point: GroundPoint & { readonly up?: number }) => WallAt;
  readonly outM: (point: GroundPoint) => number;
}

function seenOn(wall: CableWall, floorM: number, inside: boolean): Seen {
  const way = rightAlong(wall) * (inside ? -1 : 1);
  return {
    at: ({ up = floorM, ...point }) => {
      const along = dot(minus(point, wall.from), wall.along);
      return [way === 1 ? along : wall.lengthM - along, up - floorM];
    },
    outM: (point) => dot(minus(point, wall.from), wall.out),
  };
}

/** What of a cable lies on a wall: one line, or more where it leaves the wall and comes back. */
function onWall({ points }: Line, { at, outM }: Seen, longM: number): WallCable['lines'] {
  const lines: WallAt[][] = [];
  let open: WallAt[] | null = null;
  const near = (point: ModelPoint) => {
    const [out, [right]] = [outM(point), at(point)];
    return out > -BEHIND_M && out < ON_WALL_M && right > -ON_WALL_M && right < longM + ON_WALL_M;
  };
  points.slice(1).forEach((to, i) => {
    const from = points[i] as ModelPoint;
    if (!near(from) || !near(to)) {
      open = null;
      return;
    }
    const [a, b] = [at(from), at(to)];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < SHORT_M) return;
    if (open === null) {
      open = [a];
      lines.push(open);
    }
    open.push(b);
  });
  return lines;
}

/** Between two boxes further apart than this the wall is cut in two, and no part is much longer than this. */
const APART_M = 4;
const PART_M = 11;
/** A box that hangs higher than this has a picture of its own: the ones a person reaches stay large. */
const HIGH_M = 3;
const FLOOR_STEP_M = 0.1;
/** Free wall shown beside the outermost boxes. */
const BESIDE_M = 0.7;
/** An end of the wall this near a box is shown: its distance is measured from there. */
const END_M = 2.2;

type Beside = Pick<WallBox, 'middleM' | 'box'>;
const leftOf = ({ middleM, box }: Beside) => middleM - box.size.wideM / 2;
const rightOf = ({ middleM, box }: Beside) => middleM + box.size.wideM / 2;

/** A box on a wall while the wall is not yet cut in parts. */
type Hanging = Omit<WallBox, 'upM'> & { readonly floorM: number };

/** The boxes of a wall in groups that stand together. */
function partsOf(boxes: readonly Hanging[]): readonly (readonly [Hanging, ...Hanging[]])[] {
  const parts: [Hanging, ...Hanging[]][] = [];
  for (const box of [...boxes].sort((a, b) => a.middleM - b.middleM)) {
    const last = parts.at(-1);
    const [first, before] = [last?.[0], last?.at(-1)];
    const near = before !== undefined && leftOf(box) - rightOf(before) < APART_M;
    if (near && first !== undefined && rightOf(box) - leftOf(first) < PART_M) last?.push(box);
    else parts.push([box]);
  }
  return parts;
}

/** What of a wall is shown round some boxes: to the end of the wall that they stand near. */
function shownOf(
  boxes: readonly [Beside, ...Beside[]],
  longM: number,
): Pick<WallSeen, 'from' | 'to'> {
  const [first] = boxes;
  const last = boxes.at(-1) ?? first;
  const from = first.middleM <= END_M ? 0 : Math.max(0, leftOf(first) - BESIDE_M);
  const to =
    longM - last.middleM <= END_M && from > 0 ? longM : Math.min(longM, rightOf(last) + BESIDE_M);
  return { from: Math.min(from, leftOf(first)), to: Math.max(to, rightOf(last)) };
}

type Hung = Extract<WirePlace, { readonly on: 'wall' | 'inside' }>;
const hangs = (place: WirePlace | null): place is Hung =>
  place?.on === 'wall' || place?.on === 'inside';

/** A side of a wall with all that hangs there. */
interface Side extends Pick<WallSeen, 'inside' | 'floor'> {
  readonly wall: CableWall;
  readonly boxes: Hanging[];
}

/** A place of a wall on the ground, so far to the right of its left end. */
function groundAt({ wall, inside }: Side, rightM: number): GroundPoint {
  const way = rightAlong(wall) * (inside ? -1 : 1);
  return plus(wall.from, times(wall.along, way === 1 ? rightM : wall.lengthM - rightM));
}

/** Some boxes of a wall that stand together, as the picture shows them. */
function partSeen(
  side: Side,
  part: readonly [Hanging, ...Hanging[]],
  topM: number,
  lines: readonly Line[],
): WallSeen {
  const { wall, inside, floor } = side;
  const [{ floorM: base }] = part;
  const seen = seenOn(wall, base, inside);
  const boxes = part.map(({ floorM, ...box }) => ({ ...box, upM: box.lowM + floorM - base }));
  const { from, to } = shownOf(part, wall.lengthM);
  const upAt = (rightM: number) => (floor === null ? 0 : floor.upAt(groundAt(side, rightM)) - base);
  // Over a roof often enough that its ridge is seen.
  const steps = floor === null ? 1 : Math.ceil((to - from) / FLOOR_STEP_M);
  const stops = Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
  return {
    lookDeg: (wallFaceDeg(wall) + (inside ? 0 : 180)) % 360,
    ...{ inside, floor, from, to, longM: wall.lengthM, highM: topM - base },
    ...{ boxes: boxes as [WallBox, ...WallBox[]] },
    floorLine: stops.map((rightM) => [rightM, upAt(rightM)]),
    // From in the room nobody sees what lies on the outside of the wall.
    cables: inside
      ? []
      : lines.flatMap((line): WallCable[] => {
          const on = onWall(line, seen, wall.lengthM);
          return on.length === 0 ? [] : [{ kind: line.kind, mark: line.mark, lines: on }];
        }),
  };
}

/** Every wall with boxes on it, a long one in parts; and the boxes whose wall is gone. */
export function wallsSeen(
  surfaces: CableSurfaces,
  boxes: readonly BoxStands[],
  lines: readonly Line[],
): { readonly walls: readonly WallSeen[]; readonly gone: readonly BoxStands[] } {
  const gone: BoxStands[] = [];
  const sides = new Map<string, Side>();
  for (const box of boxes) {
    const { place, size } = box;
    if (!hangs(place)) continue;
    const hung = floorOfHung(surfaces, place);
    if (hung === null) {
      gone.push(box);
      continue;
    }
    const { wall, floor, floorM, at } = hung;
    const inside = place.on === 'inside';
    // By the floor and not by its height: over a sloped roof each box has another one.
    const key = `${surfaces.walls.indexOf(wall)} ${inside} ${floor?.roof}`;
    const mine = sides.get(key) ?? { wall, inside, floor, boxes: [] };
    const [middleM] = seenOn(wall, floorM, inside).at(at);
    mine.boxes.push({ box, middleM, lowM: lowOf(place, size), floorM });
    sides.set(key, mine);
  }
  return {
    gone,
    walls: [...sides.values()].flatMap((side) => {
      const topM = surfaces.floors.find(({ roof }) => roof === side.wall.roof)?.topM;
      const [low, high] = [false, true].map((up) =>
        partsOf(side.boxes.filter(({ lowM }) => lowM > HIGH_M === up)),
      );
      return [...(low ?? []), ...(high ?? [])].map((part) =>
        partSeen(side, part, topM ?? part[0].floorM, lines),
      );
    }),
  };
}
