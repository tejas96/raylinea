import { differsOn } from './drawing-differs';
import { DRAWING_WHOLE } from './drawing-frame';
import type { DrawingSheet, SheetMark, Spot } from './drawing-marks';
import { cornersOf, marksOf, type Room, shapesDrawn } from './drawing-pen';
import { roomOf, roomsMeet } from './drawing-room';
import type { DrawingCode } from './vocabulary';

/** A cloud: the line of small arcs that every drawing office puts round what is not as it was. */

/** Between a cloud and what it stands round, in millimetres. */
const ROUND = 1.2;
const LINE_WIDE = 0.4;
/** How long the arcs of its line are: small ones round one word. */
const ARC = { least: 2.4, most: 5 } as const;
/** How far an arc stands out, as a share of its length, and of how many short lines it is made. */
const ARC_OUT = 0.27;
const ARC_STEPS = 5;
/** What is not as it was and stands so near to each other is in one cloud. */
const NEAR = 10;
/** With more clouds than this on one sheet nobody sees which is which: those that are nearest become one. */
const MOST = 24;
const FURTHER = 1.6;
/** A cloud stands so far inside the frame. */
const INSIDE = ARC.most * ARC_OUT + 0.5;

const about = ({ x, y, w, h }: Room, by: number): Room => ({
  ...{ x: x - by, y: y - by, w: w + by * 2, h: h + by * 2 },
});

/** What of a room is inside the frame. */
function framed({ x, y, w, h }: Room): Room {
  const { x: left, y: top, w: wide, h: deep } = about(DRAWING_WHOLE, -INSIDE);
  const [from, over] = [Math.max(x, left), Math.max(y, top)];
  return {
    ...{ x: from, y: over },
    w: Math.min(x + w, left + wide) - from,
    h: Math.min(y + h, top + deep) - over,
  };
}

const bothOf = (a: Room, b: Room): Room => roomOf([...cornersOf(a), ...cornersOf(b)]);

/** Rooms that are so near to each other become one, till none are. */
function joined(rooms: readonly Room[], near: number): readonly Room[] {
  const apart: Room[] = [];
  for (const each of rooms) {
    let room = each;
    const meets = (other: Room) => roomsMeet(other, about(room, near));
    for (let i = apart.findIndex(meets); i >= 0; i = apart.findIndex(meets)) {
      room = bothOf(room, apart[i] as Room);
      apart.splice(i, 1);
    }
    apart.push(room);
  }
  return apart;
}

function cloudRooms(rooms: readonly Room[]): readonly Room[] {
  let near = NEAR;
  let clouds = joined(rooms, near);
  while (clouds.length > MOST) {
    near *= FURTHER;
    clouds = joined(clouds, near);
  }
  return clouds.map((room) => framed(about(room, ROUND)));
}

/** One side of a cloud, its arcs to the left of the way that it goes. */
function sideOf(from: Spot, to: Spot, arc: number): readonly Spot[] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  const arcs = Math.max(1, Math.round(long / arc));
  const [outX, outY] = [dy / long, -dx / long];
  return Array.from({ length: arcs * ARC_STEPS }, (_, i): Spot => {
    const share = i / (arcs * ARC_STEPS);
    const out = arc * ARC_OUT * Math.sin((Math.PI * (i % ARC_STEPS)) / ARC_STEPS);
    return [from[0] + dx * share + outX * out, from[1] + dy * share + outY * out];
  });
}

const cloudRing = (room: Room): readonly Spot[] => {
  const corners = cornersOf(room);
  const arc = Math.min(ARC.most, Math.max(ARC.least, Math.min(room.w, room.h) / 2));
  return corners.flatMap((from, i) => sideOf(from, corners[(i + 1) % corners.length] as Spot, arc));
};

const cloudsDrawn = (rooms: readonly Room[]): readonly SheetMark[] =>
  marksOf('cloud', [shapesDrawn({ ink: 'warn', wide: LINE_WIDE }, rooms.map(cloudRing))]);

/**
 * No cloud stands on the customer's page and on the labels, which are given away as they are, and none on the cover: the
 * list of the changes is its next sheet.
 */
const NO_CLOUDS: ReadonlySet<string> = new Set<DrawingCode>(['G-01', 'E-01', 'E-08']);

/**
 * The sheets of one drawing with a cloud round all that is not as it was. Two of one place are compared, so `before` is
 * drawn by the same release and for the same reader.
 */
export function withClouds(
  now: readonly DrawingSheet[],
  before: readonly DrawingSheet[],
): readonly DrawingSheet[] {
  const [first] = now;
  if (first === undefined || NO_CLOUDS.has(first.code)) return now;
  const differs = differsOn(now, before);
  return now.map((sheet, i) => {
    const rooms = differs[i] ?? [];
    return rooms.length === 0
      ? sheet
      : { ...sheet, page: [...sheet.page, ...cloudsDrawn(cloudRooms(rooms))] };
  });
}

/** A sheet with no cloud: they are told against one version, and another may be the one now. */
export const unclouded = <Sheet extends Pick<DrawingSheet, 'page'>>(sheet: Sheet): Sheet => ({
  ...sheet,
  page: sheet.page.filter(({ of }) => of !== 'cloud'),
});

/** Whether a cloud stands on a sheet. */
export const isClouded = ({ page }: Pick<DrawingSheet, 'page'>): boolean =>
  page.some(({ of }) => of === 'cloud');
