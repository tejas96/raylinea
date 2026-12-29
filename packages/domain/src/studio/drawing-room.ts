import { wordsWide } from './drawing-letters';
import type { DrawingMark, DrawnWords, Spot } from './drawing-marks';
import { CAPS, cornersOf, type Room, shapesDrawn } from './drawing-pen';

/** The room that words take on a sheet: none stands on another. */

/** Whether two rooms share a place. */
export const roomsMeet = (a: Room, b: Room): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const RADIANS = Math.PI / 180;

const turned = ([x, y]: Spot, deg: number): Spot => {
  const [sin, cos] = [Math.sin(deg * RADIANS), Math.cos(deg * RADIANS)];
  return [x * cos - y * sin, x * sin + y * cos];
};

/** The box round words as they are read, from their own place: a turned one is level here. */
function levelRoom({ text, size, from, serif }: DrawnWords): Room {
  const wide = wordsWide(text, size, { serif: serif === true });
  const high = size * CAPS;
  return { x: { start: 0, middle: -wide / 2, end: -wide }[from], y: -high, w: wide, h: high };
}

/** The box round words where they stand on the sheet, turned as they are. */
function wordsRing(words: DrawnWords): readonly Spot[] {
  return cornersOf(levelRoom(words)).map((corner) => {
    const [right, down] = turned(corner, -(words.turnDeg ?? 0));
    return [words.at[0] + right, words.at[1] + down];
  });
}

/** The box round words, a turned one square to the sheet. */
export const wordsRoom = (words: DrawnWords): Room => roomOf(wordsRing(words));

/** The paper's own white under the words of some marks: a line that runs there does not cross them. */
export const behindWords = (marks: readonly DrawingMark[]): readonly DrawingMark[] =>
  marks.flatMap((mark) =>
    mark.is === 'words'
      ? [shapesDrawn({ ink: 'paper', fill: 'paper', wide: 0 }, [wordsRing(mark)])]
      : [],
  );

/** The least and the most a ring takes of the paper, both ways, square to the sheet. */
export function roomOf(ring: readonly Spot[]): Room {
  const [xs, ys] = [ring.map(([x]) => x), ring.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** What of a ring lies in a room, cut at the room's sides; empty where nothing does. */
export function cutTo(ring: readonly Spot[], { x, y, w, h }: Room): readonly Spot[] {
  const sides: readonly (readonly [0 | 1, number, 1 | -1])[] = [
    [0, x, 1],
    [0, x + w, -1],
    [1, y, 1],
    [1, y + h, -1],
  ];
  return sides.reduce<readonly Spot[]>((left, [way, at, sign]) => {
    const inBy = (spot: Spot) => (spot[way] - at) * sign;
    return left.flatMap((to, i): readonly Spot[] => {
      const from = left[(i || left.length) - 1] as Spot;
      const [before, now] = [inBy(from), inBy(to)];
      const kept = now >= 0 ? [to] : [];
      if (before >= 0 === now >= 0) return kept;
      const share = before / (before - now);
      return [[from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share], ...kept];
    });
  }, ring);
}

/** The places of a line of a mark: right, down, right, down. */
export const spotsOf = (line: readonly number[]): readonly Spot[] =>
  line.flatMap((right, i): Spot[] => (i % 2 === 0 ? [[right, line[i + 1] ?? 0]] : []));

/** The boxes round a mark: one round each of its lines. */
function roomsOfMark(mark: DrawingMark): readonly Room[] {
  if (mark.is === 'words') return [wordsRoom(mark)];
  if (mark.is === 'round')
    return [{ x: mark.at[0] - mark.r, y: mark.at[1] - mark.r, w: mark.r * 2, h: mark.r * 2 }];
  if (mark.is === 'logo') return [{ x: mark.at[0], y: mark.at[1], w: mark.wide, h: mark.high }];
  return mark.at.map((line) => roomOf(spotsOf(line)));
}

/** Whether no mark reaches into a room. */
export const isClear = (marks: readonly DrawingMark[], room: Room): boolean =>
  marks.flatMap(roomsOfMark).every((other) => !roomsMeet(room, other));

/** The room of a mark that nothing else may stand on: words, and the ring or the square round them. */
const roomOfMark = (mark: DrawingMark): readonly Room[] =>
  mark.is === 'line' && mark.closed !== true ? [] : roomsOfMark(mark);

/** Whether some marks stand on none of these rooms. */
export const clearOf = (rooms: readonly Room[], marks: readonly DrawingMark[]): boolean =>
  marks.flatMap(roomOfMark).every((room) => rooms.every((other) => !roomsMeet(room, other)));

/** Whether some marks stand wholly in a room. */
export const lieIn = ({ x, y, w, h }: Room, marks: readonly DrawingMark[]): boolean =>
  marks
    .flatMap(roomOfMark)
    .every(
      (room) => room.x >= x && room.y >= y && room.x + room.w <= x + w && room.y + room.h <= y + h,
    );

/** From which share of the line from one place to another to which it lies in a room; `null`: nowhere. */
export function partInside(
  { x, y, w, h }: Room,
  [ax, ay]: Spot,
  [bx, by]: Spot,
): readonly [from: number, to: number] | null {
  let [enters, leaves] = [0, 1];
  // How far the line goes towards each of the four sides, and how far off that side it begins.
  for (const [goes, off] of [
    [ax - bx, ax - x],
    [bx - ax, x + w - ax],
    [ay - by, ay - y],
    [by - ay, y + h - ay],
  ] as const) {
    if (goes === 0 && off <= 0) return null;
    if (goes < 0) enters = Math.max(enters, off / goes);
    if (goes > 0) leaves = Math.min(leaves, off / goes);
  }
  return enters < leaves ? [enters, leaves] : null;
}

/** Whether the edge of one of these outlines runs through words of some marks. */
const acrossEdge = (rings: readonly (readonly Spot[])[], marks: readonly DrawingMark[]): boolean =>
  marks.some((mark) => {
    if (mark.is !== 'words') return false;
    const room = levelRoom(mark);
    // Each edge as the words see it, from their own place and with their own turn.
    const seen = ([right, down]: Spot): Spot =>
      turned([right - mark.at[0], down - mark.at[1]], mark.turnDeg ?? 0);
    return rings.some((ring) => {
      const corners = ring.map(seen);
      return corners.some((from, i) =>
        partInside(room, from, corners[(i + 1) % corners.length] as Spot),
      );
    });
  });

/**
 * The places that words may take, first those that no edge of these outlines runs through: one runs
 * under them only where they have no other place.
 */
export function waysOffEdges(
  rings: readonly (readonly Spot[])[],
  ways: readonly (readonly DrawingMark[])[],
): readonly (readonly DrawingMark[])[] {
  const across = ways.filter((way) => acrossEdge(rings, way));
  return [
    ...ways.filter((way) => !across.includes(way)),
    ...across.map((way) => [...behindWords(way), ...way]),
  ];
}

/** Words that keep clear of each other. */
export interface WordsPlaced {
  /** Takes the room of some marks; `false`, and nothing taken, where something stands there already. */
  readonly take: (marks: readonly DrawingMark[]) => boolean;
  /** Takes it all the same. */
  readonly keep: (marks: readonly DrawingMark[]) => void;
}

export function wordsPlaced(): WordsPlaced {
  const taken: Room[] = [];
  return {
    keep: (marks) => void taken.push(...marks.flatMap(roomOfMark)),
    take: (marks) => {
      const rooms = marks.flatMap(roomOfMark);
      if (rooms.some((room) => taken.some((other) => roomsMeet(room, other)))) return false;
      taken.push(...rooms);
      return true;
    },
  };
}
