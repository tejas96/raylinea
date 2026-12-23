import type { KeepOff } from './label-layout';
import type { ScreenPoint } from './screen-shapes';

/**
 * Where LiDAR's pins stand on the screen (the LiDAR board, frames 5–7; L6): a dot on
 * its roof and a short number just over it. A roof off the frame has no pin; a number that would
 * stand on a control is not drawn, its roof being under the control too; near an edge the number
 * moves in and the dot stays; close ones join into one mark over the middle of their dots. Every
 * size is in CSS pixels: the screen measures, this decides.
 */

/** One drawn roof's pin as the screen measured it. */
export interface PinAsk {
  readonly roof: number;
  /** The roof's spot on the screen; `null` behind the camera. */
  readonly dot: ScreenPoint | null;
  /** Its number's width. */
  readonly width: number;
}

/** The room the pins stand in, and the controls they keep off (the label layout's own shape). */
export interface PinRoom {
  readonly width: number;
  readonly height: number;
  /** A number's height: the studio's tag height. */
  readonly tagHeight: number;
  /** A joined mark's own tag width ("2 roofs"), as the screen measured it. */
  readonly joinedWidth: number;
  readonly keepOff: readonly KeepOff[];
}

/** One mark on the screen: a pin, or close pins joined. */
export interface PinLaid {
  /** Its roofs, lowest index first: one for a pin, more for a joined mark. */
  readonly roofs: readonly number[];
  /** Each roof's dot. */
  readonly dots: readonly ScreenPoint[];
  /** The number's middle. */
  readonly at: ScreenPoint;
}

/** A pin keeps this far inside the frame's edge. */
export const PIN_EDGE_PX = 8;
/** The gap between a dot and the foot of its number. */
export const PIN_LIFT_PX = 9;
/** Two numbers this near, or a number and a control, touch. */
const TOUCH_PX = 4;

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface Mark {
  readonly roofs: number[];
  readonly dots: ScreenPoint[];
  readonly width: number;
  /** The foot of its number. */
  readonly foot: number;
  readonly box: Box;
}

const touch = (a: Box, b: Box) =>
  a.left < b.right + TOUCH_PX &&
  a.right > b.left - TOUCH_PX &&
  a.top < b.bottom + TOUCH_PX &&
  a.bottom > b.top - TOUCH_PX;

const boxOfControl = ({ at, width, height }: KeepOff): Box => ({
  left: at.x - width / 2,
  top: at.y - height / 2,
  right: at.x + width / 2,
  bottom: at.y + height / 2,
});

/** A number over `x`, its foot at `foot`, moved in from the side edges; `null` past the top. */
function numberBox(x: number, foot: number, width: number, room: PinRoom): Box | null {
  const top = foot - room.tagHeight;
  if (top < PIN_EDGE_PX) return null;
  const middle = Math.min(
    room.width - PIN_EDGE_PX - width / 2,
    Math.max(PIN_EDGE_PX + width / 2, x),
  );
  return { left: middle - width / 2, top, right: middle + width / 2, bottom: foot };
}

const onFrame = (dot: ScreenPoint, room: PinRoom) =>
  dot.x >= PIN_EDGE_PX &&
  dot.x <= room.width - PIN_EDGE_PX &&
  dot.y >= PIN_EDGE_PX &&
  dot.y <= room.height - PIN_EDGE_PX;

/** Two marks as one: over the middle of their dots, at the higher number, its own tag's width. */
function joined(a: Mark, b: Mark, room: PinRoom): Mark | null {
  const dots = [...a.dots, ...b.dots];
  const x = dots.reduce((sum, dot) => sum + dot.x, 0) / dots.length;
  const foot = Math.min(a.foot, b.foot);
  const width = room.joinedWidth;
  const box = numberBox(x, foot, width, room);
  return box === null ? null : { roofs: [...a.roofs, ...b.roofs], dots, width, foot, box };
}

export function lidarPinsLaidOf(asks: readonly PinAsk[], room: PinRoom): PinLaid[] {
  const controls = room.keepOff.map(boxOfControl);
  const clear = (box: Box) => !controls.some((control) => touch(box, control));
  let marks: Mark[] = asks.flatMap((ask) => {
    const { dot } = ask;
    if (dot === null || !onFrame(dot, room)) return [];
    const foot = dot.y - PIN_LIFT_PX;
    const box = numberBox(dot.x, foot, ask.width, room);
    if (box === null || !clear(box)) return [];
    return [{ roofs: [ask.roof], dots: [dot], width: ask.width, foot, box }];
  });
  // Close ones join, one pair at a time, until none touch; a mark that then lands on a control goes.
  for (let i = 0; i < marks.length; i += 1) {
    for (let j = i + 1; j < marks.length; j += 1) {
      const a = marks[i] as Mark;
      const b = marks[j] as Mark;
      if (!touch(a.box, b.box)) continue;
      const both = joined(a, b, room);
      marks = marks.filter((_, k) => k !== i && k !== j);
      if (both !== null) marks.push(both);
      i = -1;
      break;
    }
  }
  return marks
    .filter((mark) => clear(mark.box))
    .map((mark) => {
      const order = mark.roofs.map((roof, k) => ({ roof, dot: mark.dots[k] as ScreenPoint }));
      order.sort((a, b) => a.roof - b.roof);
      return {
        roofs: order.map((one) => one.roof),
        dots: order.map((one) => one.dot),
        at: { x: (mark.box.left + mark.box.right) / 2, y: mark.foot - room.tagHeight / 2 },
      };
    })
    .sort((a, b) => (a.roofs[0] ?? 0) - (b.roofs[0] ?? 0));
}
