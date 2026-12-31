import { type GroundPoint, meanOf } from './ground';
import type { WirePlace } from './wiring';
import { BOXES_ON_BOARD, boardsOf } from './wiring-boards';
import { BOARD_ROOM_M, type RowSize, type StandSize } from './wiring-stand-size';
import { freeStands, type Standing } from './wiring-stands-free';
import {
  bestWallSpot,
  hungAt,
  rightAlong,
  type SpotsAsk,
  type TakenWall,
  type WallSpot,
  wallOfPlace,
  wallSpotAt,
} from './wiring-wall-spots';

/**
 * Where the studio stands the inverters by itself: on a wall a hand reaches, out of the sun,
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
  /** How many boxes each AC board takes, in their order; 6 each where it is not told. */
  readonly boards?: readonly number[] | undefined;
  /** The row starts `leftM` to the left of this one: with its first one there, one more only adds its end. */
  readonly from?: { readonly place: WirePlace; readonly leftM: number } | undefined;
}

/** The most boxes that hang in one row; more hang in a row for each board, near its own strings. */
export const BOXES_IN_ROW = 8;

/** A place for each box, and one for the meter where nobody told where it is. */
export interface Stands {
  readonly boxes: readonly WirePlace[];
  readonly meter: WirePlace | null;
}

export const middleOf = (points: readonly GroundPoint[]): GroundPoint =>
  points.length === 0 ? { east: 0, north: 0 } : meanOf(points);

/** Things in the groups that share a board, by how many each takes. */
function byBoard<Item>(items: readonly Item[], boards: readonly number[] | undefined) {
  if (boards === undefined) return boardsOf(items);
  let at = 0;
  return boards.map((count) => {
    const from = at;
    at += count;
    return items.slice(from, at);
  });
}

/**
 * The room each box takes along its wall, and in it the room of the board that stands on its left: beside
 * the middle box of a group, where there is more than one group (`gridStandsOf`). Its DCDB stands on its right.
 */
export function roomsOf(sizes: readonly RowSize[], boards?: readonly number[]) {
  const many = sizes.length > BOXES_ON_BOARD;
  return byBoard(sizes, boards).flatMap((group) =>
    group.map(({ wideM, sideM, rightM }, i) => {
      const boardM = many && i === Math.floor((group.length - 1) / 2) ? BOARD_ROOM_M : 0;
      return { boardM, rightM, wideM: wideM + sideM + boardM + rightM };
    }),
  );
}

/** The stretches of the walls that something takes already. */
export const takenBy = ({ stood, surfaces }: StandsAsk): readonly TakenWall[] =>
  stood.flatMap(({ place, wideM }) => {
    if (place.on !== 'wall') return [];
    const found = wallOfPlace(surfaces, place);
    if (found === null) return [];
    return [{ wall: found.wall, from: found.alongM - wideM / 2, to: found.alongM + wideM / 2 }];
  });

/** The wall for a row: on from where its first one hangs now, else the best there is. */
function rowSpot(
  ask: StandsAsk,
  near: GroundPoint,
  wideM: number,
  taken: readonly TakenWall[],
  /** The row before it. */
  before?: TakenWall,
): WallSpot | null {
  const { from, surfaces } = ask;
  const now = from?.place.on === 'wall' ? wallOfPlace(surfaces, from.place) : null;
  if (from !== undefined && now !== null) {
    const { wall } = now;
    const alongM = now.alongM + rightAlong(wall) * (wideM / 2 - from.leftM);
    const spot = wallSpotAt(ask, { wall, alongM }, wideM, taken);
    if (spot !== null) return spot;
  }
  const best = bestWallSpot(ask, near, wideM, taken);
  if (best === null || before === undefined || best.wall !== before.wall) return best;
  // Its best place is beside the row before it, with little more than the meter between them: the numbers
  // then go on to the right, 7 after 6.
  const { wall, from: start, to } = before;
  const apartM = Math.max(start - best.alongM, best.alongM - to) - wideM / 2;
  if (apartM > 2 * METER_ROOM_M) return best;
  const by = rightAlong(wall);
  const next = (by > 0 ? to : start) + (by * wideM) / 2;
  return wallSpotAt(ask, { wall, alongM: next }, wideM, taken) ?? best;
}

/** A box with the room it takes in its row (`roomsOf`), and the panels it is near. */
interface InRow {
  readonly size: StandSize;
  readonly room: ReturnType<typeof roomsOf>[number];
  readonly panels: readonly GroundPoint[];
}

/** All in one row beside each other, 1 to the left; `null` where no wall has the room, or one never hangs. */
function inOneRow(
  ask: StandsAsk,
  row: readonly InRow[],
  taken: readonly TakenWall[],
  /** The room for the meter in it. */
  meterM: number,
  before: TakenWall | undefined,
): (Stands & { readonly takes: TakenWall }) | null {
  if (row.some(({ size }) => size.onFloor === true)) return null;
  const wideM = row.reduce((sum, { room }) => sum + room.wideM, 0) + meterM;
  const served = row.flatMap(({ panels }) => panels);
  const looked = { ...ask, panelsEach: served.length / row.length };
  const spot = rowSpot(looked, middleOf(served), wideM, taken, before);
  if (spot === null) return null;
  // From the left, as a person who stands before the wall sees it.
  const by = rightAlong(spot.wall);
  const left = spot.alongM - (by * wideM) / 2;
  let at = left + by * meterM;
  const boxes = row.map(({ size, room }) => {
    const middle = at + (by * (room.wideM + room.boardM - room.rightM)) / 2;
    at += by * room.wideM;
    return hungAt(spot, middle, size.highM);
  });
  const meter = meterM === 0 ? null : hungAt(spot, left + (by * meterM) / 2, METER_HIGH_M);
  const { wall, alongM } = spot;
  return { boxes, meter, takes: { wall, from: alongM - wideM / 2, to: alongM + wideM / 2 } };
}
/** The meter with the board beside it, and between them and the first box its cables. */
export const METER_ROOM_M = 1.6;
const METER_HIGH_M = 0.36;

/** What the boxes of one ask have taken so far, and the meter once it hangs. */
interface Laying {
  readonly ask: StandsAsk;
  readonly taken: readonly TakenWall[];
  readonly stood: readonly Standing[];
  readonly boxes: readonly WirePlace[];
  readonly hung: WirePlace | null;
  /** The row that hung last. */
  readonly before?: TakenWall;
}

/**
 * Some boxes in one row; where no wall has the room, each half of them in a row of its own, and one alone on
 * the roof, then on the ground beside it. `null` where nothing is free.
 */
function inRows(laying: Laying, row: readonly InRow[]): Laying | null {
  const { ask, taken, stood, boxes, hung } = laying;
  // A wall too short for both still takes one alone: the meter then hangs by itself.
  const one =
    inOneRow(ask, row, taken, ask.meter === null ? METER_ROOM_M : 0, laying.before) ??
    (ask.meter === null && row.length === 1 ? inOneRow(ask, row, taken, 0, laying.before) : null);
  if (one !== null) {
    const { meter, takes } = one;
    return {
      ask: { ...ask, from: undefined, ...(meter === null ? {} : { meter: meter.at }) },
      ...{ taken: [...taken, takes], stood, boxes: [...boxes, ...one.boxes], hung: hung ?? meter },
      before: takes,
    };
  }
  const [first] = row;
  if (first === undefined) return laying;
  if (row.length > 1) {
    const half = Math.ceil(row.length / 2);
    const left = inRows(laying, row.slice(0, half));
    return left === null ? null : inRows(left, row.slice(half));
  }
  const place = freeStands(ask, first.size)({ near: middleOf(first.panels), before: stood });
  if (place === null) return null;
  return {
    ...laying,
    stood: [...stood, { at: place.at, wideM: first.size.wideM }],
    boxes: [...boxes, place],
  };
}

/**
 * Where each box of a wiring stands: up to 8 in one row on the best wall, more in a row for each board
 * near its own strings, then on the roof, then on the ground beside it. Beside boxes that stand already, near
 * the last of them. `null` where nothing is free.
 */
export function standsOf(
  ask: StandsAsk,
  sizes: readonly RowSize[],
  panelsOf: readonly (readonly GroundPoint[])[],
): Stands | null {
  const rooms = roomsOf(sizes, ask.boards);
  const all = sizes.map(
    (size, i): InRow => ({
      ...{ size, panels: panelsOf[i] ?? [] },
      room: rooms[i] ?? { boardM: 0, rightM: 0, wideM: size.wideM + size.sideM },
    }),
  );
  const start: Laying = {
    ...{ ask, taken: takenBy(ask), boxes: [], hung: null },
    stood: ask.stood.map(({ place, wideM }) => ({ at: place.at, wideM })),
  };
  const rows = all.length > BOXES_IN_ROW ? byBoard(all, ask.boards) : all.length > 0 ? [all] : [];
  const laid = rows.reduce<Laying | null>(
    (laying, row) => (laying === null ? null : inRows(laying, row)),
    start,
  );
  if (laid === null) return null;
  return { boxes: laid.boxes, meter: ask.meter === null ? meterOf(laid, panelsOf.flat()) : null };
}

/** The meter as a row hung it, or by itself where every box stands on the roof or on the ground. */
function meterOf({ hung, ask, taken }: Laying, panels: readonly GroundPoint[]): WirePlace | null {
  if (hung !== null) return hung;
  const spot = rowSpot(ask, middleOf(panels), METER_ROOM_M, taken);
  return spot === null ? null : hungAt(spot, spot.alongM, METER_HIGH_M);
}
