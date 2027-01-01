import { type Camera, type Object3D, Vector3 } from 'three';
import type { ChromeRoom } from '../hooks/use-chrome-room';

/** Where a handle of the row in hand stands on the screen. */

const projected = new Vector3();

/** A box of the screen a mark of the map keeps clear of, by its middle and its half sides. */
export interface MarkBox {
  readonly x: number;
  readonly y: number;
  readonly halfX: number;
  readonly halfY: number;
}

/**
 * The part at the map's foot and each block of tools, as boxes no mark may touch: they are glass, so one
 * under them would shine through beside their buttons, or be cut by their edge.
 */
export const barsOver = (
  { foot, tools }: Pick<ChromeRoom, 'foot' | 'tools'>,
  height: number,
): readonly MarkBox[] => [
  ...(foot === null
    ? []
    : [
        {
          ...{ x: (foot.left + foot.right) / 2, y: height - foot.tall / 2 },
          ...{ halfX: (foot.right - foot.left) / 2, halfY: foot.tall / 2 },
        },
      ]),
  ...tools.map(({ left, top, wide, high }) => ({
    ...{ x: left + wide / 2, y: top + high / 2 },
    ...{ halfX: wide / 2, halfY: high / 2 },
  })),
];

export const overlaps = (a: MarkBox, b: MarkBox) =>
  Math.abs(a.x - b.x) < a.halfX + b.halfX && Math.abs(a.y - b.y) < a.halfY + b.halfY;

/** A mark this near another touches it, in CSS pixels. */
const CLEAR_PX = 4;

/** How much further out along its own way a mark stands to touch none of these. */
export function outPast(
  { x, y, way, halfX, halfY }: MarkBox & { readonly way: number },
  taken: readonly MarkBox[],
): number {
  const [east, down] = [Math.cos(way), Math.sin(way)];
  const past = (from: number, step: number, half: number) =>
    step === 0 ? Number.POSITIVE_INFINITY : (half - Math.sign(step) * from) / Math.abs(step);
  // Twice round: one box passed may lead into another before it.
  return [...taken, ...taken].reduce((out, box) => {
    const at = { x: x + out * east, y: y + out * down, halfX, halfY };
    const round = { ...box, halfX: box.halfX + CLEAR_PX, halfY: box.halfY + CLEAR_PX };
    if (!overlaps(at, round)) return out;
    return (
      out +
      Math.min(
        past(at.x - box.x, east, round.halfX + halfX),
        past(at.y - box.y, down, round.halfY + halfY),
      )
    );
  }, 0);
}

type ScenePoint = readonly [number, number, number];
interface Size {
  readonly width: number;
  readonly height: number;
}

/** Where a point of the handle's own group falls on the screen, in the canvas's pixels. */
function onScreen(el: Object3D, point: ScenePoint, camera: Camera, size: Size) {
  projected.set(...point);
  if (el.parent !== null) projected.applyMatrix4(el.parent.matrixWorld);
  projected.project(camera);
  return {
    x: (projected.x + 1) * (size.width / 2),
    y: (1 - projected.y) * (size.height / 2),
  };
}

/**
 * A handle out from the row's edge: where it stands on the ground, or this many pixels out, the
 * larger — so a finger on it never covers the row at any zoom — and the way out, in radians from the
 * screen's right, clockwise.
 */
export function handleOut(
  el: Object3D,
  [edge, stand]: readonly [ScenePoint, ScenePoint],
  camera: Camera,
  size: Size,
  leastPx: number,
  /** What stands there is wider than it is high: this much further out where the way is sideways. */
  widePx = 0,
): { readonly x: number; readonly y: number; readonly way: number } {
  const from = onScreen(el, edge, camera, size);
  const to = onScreen(el, stand, camera, size);
  const way = Math.atan2(to.y - from.y, to.x - from.x);
  const least = leastPx + widePx * Math.abs(Math.cos(way));
  const out = Math.max(least, Math.hypot(to.x - from.x, to.y - from.y));
  return { x: from.x + out * Math.cos(way), y: from.y + out * Math.sin(way), way };
}
