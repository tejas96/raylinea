import type { SteelSize } from './steel-frame';

/**
 * A steel section's true outline, in mm about its middle: x across its width, y up its
 * height. The 3D extrudes it into a unit bar; the card draws the same outline as its picture. A C has its
 * lips, a tube its hole, an angle its two legs; an open name the app does not know is drawn as a box.
 */

/** A point of an outline, in mm. */
export type OutlinePoint = readonly [number, number];

export interface SectionOutline {
  /** The outside, counter-clockwise. */
  readonly outer: readonly OutlinePoint[];
  /** Holes, clockwise: a tube's inside. */
  readonly holes: readonly (readonly OutlinePoint[])[];
}

/** A strut's lips, turned in, where its size names none: three times its wall. */
const STRUT_LIP_WALLS = 3;

/** Points round a circle, counter-clockwise from the right. */
const PIPE_SIDES = 16;

function ring(radius: number, clockwise: boolean): OutlinePoint[] {
  const points: OutlinePoint[] = [];
  for (let i = 0; i < PIPE_SIDES; i++) {
    const turn = ((clockwise ? -i : i) / PIPE_SIDES) * Math.PI * 2;
    points.push([Math.cos(turn) * radius, Math.sin(turn) * radius]);
  }
  return points;
}

const box = (w: number, h: number): OutlinePoint[] => [
  [-w / 2, -h / 2],
  [w / 2, -h / 2],
  [w / 2, h / 2],
  [-w / 2, h / 2],
];

/** A channel open to the right: its web on the left, its flanges, and lips `lip` long turned back. */
function channel(h: number, b: number, t: number, lip: number): OutlinePoint[] {
  const [x0, x1, y0, y1] = [-b / 2, b / 2, -h / 2, h / 2];
  const l = Math.max(lip, t);
  const points: OutlinePoint[] = [
    [x1, y1 - l],
    [x1, y1],
    [x0, y1],
    [x0, y0],
    [x1, y0],
    [x1, y0 + l],
    [x1 - t, y0 + l],
    [x1 - t, y0 + t],
    [x0 + t, y0 + t],
    [x0 + t, y1 - t],
    [x1 - t, y1 - t],
    [x1 - t, y1 - l],
  ];
  return points;
}

/** An angle: one leg up the left, one along the foot. */
const angle = (h: number, b: number, t: number): OutlinePoint[] => [
  [-b / 2, -h / 2],
  [b / 2, -h / 2],
  [b / 2, -h / 2 + t],
  [-b / 2 + t, -h / 2 + t],
  [-b / 2 + t, h / 2],
  [-b / 2, h / 2],
];

/** A Z: its top flange to the right, its foot to the left, each with a lip `lip` long turned back. */
function zed(h: number, b: number, t: number, lip: number): OutlinePoint[] {
  const [x, y] = [b - t / 2, h / 2];
  const l = Math.max(lip, t);
  return [
    [-x, -y],
    [t / 2, -y],
    [t / 2, y - t],
    [x - t, y - t],
    [x - t, y - l],
    [x, y - l],
    [x, y],
    [-t / 2, y],
    [-t / 2, t - y],
    [t - x, t - y],
    [t - x, l - y],
    [-x, l - y],
  ];
}

/** A top hat: a channel turned down, its brims out at the foot. */
function hat(h: number, b: number, t: number, brim: number): OutlinePoint[] {
  const [x0, x1, y0, y1] = [-b / 2, b / 2, -h / 2, h / 2];
  return [
    [x0 - brim, y0],
    [x0 + t, y0],
    [x0 + t, y1 - t],
    [x1 - t, y1 - t],
    [x1 - t, y0],
    [x1 + brim, y0],
    [x1 + brim, y0 + t],
    [x1, y0 + t],
    [x1, y1],
    [x0, y1],
    [x0, y0 + t],
    [x0 - brim, y0 + t],
  ];
}

/** A section's outline, by its shape. */
export function sectionOutlineOf(
  size: Pick<SteelSize, 'shape' | 'h' | 'b' | 't' | 'lip'>,
): SectionOutline {
  const { h, b, t } = size;
  const lip = size.lip ?? 0;
  switch (size.shape) {
    case 'c':
      return { outer: channel(h, b, t, lip), holes: [] };
    case 'u':
      return { outer: channel(h, b, t, t), holes: [] };
    case 'strut':
      return { outer: channel(h, b, t, lip || t * STRUT_LIP_WALLS), holes: [] };
    case 'square':
    case 'box':
    case 'rail':
      return { outer: box(b, h), holes: [box(b - 2 * t, h - 2 * t).reverse()] };
    case 'pipe':
      return { outer: ring(h / 2, false), holes: [ring(h / 2 - t, true)] };
    case 'angle':
      return { outer: angle(h, b, t), holes: [] };
    case 'z':
      return { outer: zed(h, b, t, lip), holes: [] };
    case 'hat':
      return { outer: hat(h, b, t, lip), holes: [] };
    default:
      return { outer: box(b, h), holes: [] };
  }
}
