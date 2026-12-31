import type { DrawnLine, SheetMark, Spot } from './drawing-marks';
import { flat, type Room } from './drawing-pen';
import { cutTo, lieIn, partInside, roomOf, spotsOf } from './drawing-room';

/** The part of a plan that a window of the sheet shows. */

/** What of an open line lies in a room: one piece, or more where it leaves and comes back. */
export function lineIn(line: readonly Spot[], room: Room): readonly (readonly Spot[])[] {
  const pieces: Spot[][] = [];
  let open: Spot[] | null = null;
  line.slice(1).forEach((to, i) => {
    const from = line[i] as Spot;
    const part = partInside(room, from, to);
    if (part === null) {
      open = null;
      return;
    }
    const [a, b] = part.map(
      (share): Spot => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share],
    ) as [Spot, Spot];
    if (open === null || part[0] > 0) {
      open = [a, b];
      pieces.push(open);
    } else open.push(b);
    if (part[1] < 1) open = null;
  });
  return pieces;
}

const within = (inner: Room, room: Room): boolean =>
  inner.x >= room.x &&
  inner.y >= room.y &&
  inner.x + inner.w <= room.x + room.w &&
  inner.y + inner.h <= room.y + room.h;

/** A line or some shapes, cut. A shape has no edge where the window cuts it. */
function lineCut(mark: SheetMark & DrawnLine, room: Room): readonly SheetMark[] {
  const lines = mark.at.map(spotsOf);
  const { closed, fill, ...open } = mark;
  const drawn = (of: SheetMark & Omit<DrawnLine, 'at'>, at: readonly (readonly Spot[])[]) =>
    at.length === 0 ? [] : [{ ...of, at: at.map(flat) }];
  if (closed !== true)
    return drawn(
      open,
      lines.flatMap((line) => lineIn(line, room)),
    );
  const whole = lines.filter((ring) => within(roomOf(ring), room));
  const across = lines.filter((ring) => !whole.includes(ring));
  const parts = across.map((ring) => cutTo(ring, room)).filter((ring) => ring.length > 0);
  const edges = across.flatMap((ring) => lineIn([...ring, ring[0] as Spot], room));
  return [
    ...(fill === undefined ? [] : drawn({ ...open, closed, fill, ink: fill, wide: 0 }, parts)),
    ...(mark.wide === 0 ? [] : drawn(open, edges)),
    ...drawn(mark, whole),
  ];
}

/** The marks of a plan as far as a window shows them; words and rounds only where they stand in it whole. */
export const marksCut = (marks: readonly SheetMark[], room: Room): readonly SheetMark[] =>
  marks.flatMap((mark) => {
    if (mark.is === 'line') return lineCut(mark, room);
    return lieIn(room, [mark]) ? [mark] : [];
  });
