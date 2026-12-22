import { floorUnder, outBy, times } from './cable-surfaces';
import { type GroundPoint, meanOf } from './ground';
import { between, pointInside } from './roof-shape';
import type { WirePlace } from './wiring';
import { BOXES_ON_BOARD, boardsOf } from './wiring-boards';
import { plus } from './wiring-places';
import { BOARD_ROOM_M, type StandSize } from './wiring-stand-size';
import {
  bestWallSpot,
  FRONT_M,
  FULL_TURN,
  hungAt,
  LOOK_M,
  rightAlong,
  type SpotsAsk,
  type TakenWall,
  wallFaceDeg,
  wallOfPlace,
} from './wiring-wall-spots';

/**
 * Where the studio stands the inverters by itself (`T-M05-006`): on a wall a hand reaches, out of the sun,
 * near the strings and the meter, with the free space round each that its maker asks for. A person may
 * move one to any other place.
 */

/** Something that stands already, and the room it takes along its wall. */
export interface Stood {
  readonly place: WirePlace;
  readonly wideM: number;
}

export interface StandsAsk extends SpotsAsk {
  /** What stands already and stays: the new ones stand beside the last of them. */
  readonly stood: readonly Stood[];
}

const ROOF_IN_M = 0.55;
const HALF_TURN = 180;

/** On a roof with no free wall it stands on its own stand, near the edge and away from what stands there. */
function onRoof(
  ask: StandsAsk,
  near: GroundPoint,
  before: readonly GroundPoint[],
): WirePlace | null {
  let best: { at: GroundPoint; id: string; far: number; faceDeg: number } | null = null;
  for (const wall of ask.surfaces.walls) {
    const floor = ask.surfaces.floors.find(({ roof }) => roof === wall.roof);
    if (floor === undefined || floor.normalAt(wall.from).up < 1) continue;
    for (let along = 1; along < wall.lengthM - 1; along += LOOK_M * 2) {
      const at = outBy(plus(wall.from, times(wall.along, along)), wall.out, -ROOF_IN_M);
      const far = between(at, near);
      if (best !== null && far >= best.far) continue;
      const clear =
        pointInside(at, floor.corners) &&
        !floor.keeps.some((ring) => pointInside(at, ring)) &&
        floorUnder(ask.surfaces, at)?.roof === floor.roof &&
        before.every((other) => between(at, other) > FRONT_M);
      if (clear) {
        best = { at, id: floor.id, far, faceDeg: (wallFaceDeg(wall) + HALF_TURN) % FULL_TURN };
      }
    }
  }
  return best === null
    ? null
    : { on: 'roof', roof: best.id, at: best.at, faceDeg: best.faceDeg, setBy: 'system' };
}

/** The most boxes that hang in one row; more stand each near its own strings. */
export const BOXES_IN_ROW = 8;

/** A place for each box, and one for the meter where nobody told where it is. */
export interface Stands {
  readonly boxes: readonly WirePlace[];
  readonly meter: WirePlace | null;
}

const middleOf = (points: readonly GroundPoint[]): GroundPoint =>
  points.length === 0 ? { east: 0, north: 0 } : meanOf(points);

/**
 * The room each box takes along its wall, and in it the room of the board that stands on its left: beside
 * the middle box of a group, where there is more than one group (`gridStandsOf`).
 */
function roomsOf(sizes: readonly StandSize[]) {
  const many = sizes.length > BOXES_ON_BOARD;
  return boardsOf(sizes).flatMap((group) =>
    group.map(({ wideM, sideM }, i) => {
      const boardM = many && i === Math.floor((group.length - 1) / 2) ? BOARD_ROOM_M : 0;
      return { boardM, wideM: wideM + sideM + boardM };
    }),
  );
}

/** The stretches of the walls that something takes already. */
const takenBy = ({ stood, surfaces }: StandsAsk): readonly TakenWall[] =>
  stood.flatMap(({ place, wideM }) => {
    if (place.on !== 'wall') return [];
    const found = wallOfPlace(surfaces, place);
    if (found === null) return [];
    return [{ wall: found.wall, from: found.alongM - wideM / 2, to: found.alongM + wideM / 2 }];
  });

/** All in one row beside each other, the first nearest the meter; `null` where no wall has the room. */
function inOneRow(ask: StandsAsk, sizes: readonly StandSize[], panels: readonly GroundPoint[]) {
  const rooms = roomsOf(sizes);
  const meterM = ask.meter === null ? METER_ROOM_M : 0;
  const wideM = rooms.reduce((sum, room) => sum + room.wideM, 0) + meterM;
  const spot = bestWallSpot(ask, middleOf(panels), wideM, takenBy(ask));
  if (spot === null) return null;
  // From the left, as a person who stands before the wall sees it.
  const by = rightAlong(spot.wall);
  const left = spot.alongM - (by * wideM) / 2;
  let at = left + by * meterM;
  const boxes = sizes.map((size, i) => {
    const room = rooms[i] ?? { boardM: 0, wideM: 0 };
    const middle = at + (by * (room.wideM + room.boardM)) / 2;
    at += by * room.wideM;
    return hungAt(spot, middle, size.highM);
  });
  const meter = meterM === 0 ? null : hungAt(spot, left + (by * meterM) / 2, METER_HIGH_M);
  return { boxes, meter };
}
/** The meter with the board beside it. */
export const METER_ROOM_M = 1.3;
const METER_HIGH_M = 0.36;

/** Each box near its own strings, or beside the ones that stand already. */
function eachApart(
  ask: StandsAsk,
  sizes: readonly StandSize[],
  panelsOf: readonly (readonly GroundPoint[])[],
): readonly WirePlace[] | null {
  const taken = [...takenBy(ask)];
  const stood = ask.stood.map(({ place }) => place.at);
  const places: WirePlace[] = [];
  const rooms = roomsOf(sizes);
  for (const [i, size] of sizes.entries()) {
    const near = middleOf(panelsOf[i] ?? []);
    const { wideM, boardM } = rooms[i] ?? { wideM: size.wideM + size.sideM, boardM: 0 };
    const spot = bestWallSpot(ask, near, wideM, taken);
    if (spot !== null) {
      taken.push({ wall: spot.wall, from: spot.alongM - wideM / 2, to: spot.alongM + wideM / 2 });
      const middle = spot.alongM + (rightAlong(spot.wall) * boardM) / 2;
      places.push(hungAt(spot, middle, size.highM));
      continue;
    }
    const place = onRoof(ask, near, stood);
    if (place === null) return null;
    stood.push(place.at);
    places.push(place);
  }
  return places;
}

/**
 * Where each box of a wiring stands: up to 8 in one row on the best wall, more or where no wall has the
 * room each near its own strings, and on the roof where there is no wall. Beside boxes that stand already,
 * near the last of them. `null` where nothing is free.
 */
export function standsOf(
  ask: StandsAsk,
  sizes: readonly StandSize[],
  panelsOf: readonly (readonly GroundPoint[])[],
): Stands | null {
  const all = panelsOf.flat();
  const row = sizes.length <= BOXES_IN_ROW ? inOneRow(ask, sizes, all) : null;
  if (row !== null) return row;
  const boxes = eachApart(ask, sizes, panelsOf);
  if (boxes === null) return null;
  const spot =
    ask.meter === null ? bestWallSpot(ask, middleOf(all), METER_ROOM_M, takenBy(ask)) : null;
  return { boxes, meter: spot === null ? null : hungAt(spot, spot.alongM, METER_HIGH_M) };
}

/**
 * The order in which many boxes are numbered: along the walls near their strings, so those of one board
 * stand beside each other and the numbers go round the building.
 */
export function orderAlongWalls(
  ask: SpotsAsk,
  sizes: readonly StandSize[],
  panelsOf: readonly (readonly GroundPoint[])[],
): readonly number[] {
  const at = sizes.map((size, i) => {
    const spot = bestWallSpot(ask, middleOf(panelsOf[i] ?? []), size.wideM + size.sideM, []);
    const wall = spot === null ? -1 : ask.surfaces.walls.indexOf(spot.wall);
    return { i, wall, alongM: spot?.alongM ?? 0 };
  });
  return at.sort((a, b) => a.wall - b.wall || a.alongM - b.alongM || a.i - b.i).map(({ i }) => i);
}
