import type { Form } from '../scene/files';
import { mix, type Point } from '../scene/maths';

type Vector = readonly [number, number, number];

export const panels = Array.from({ length: 26 }, (_, index) => {
  const row = index < 13 ? 0 : 1;
  const column = index % 13;
  return { index, row, column, x: 7.332 - 1.146 * column, s: row * 2.29 };
});
export type Panel = (typeof panels)[number];

const cellsAcross = 4;
const cellsUp = 7;
export const cellsPerPanel = cellsAcross * cellsUp;

const minus = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vector): Vector => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const eye: Vector = [21.5, -23.5, 0.95];
const target: Vector = [0.2, 0, 3.3];
const forward = unit(minus(target, eye));
const right = unit(cross(forward, [0, 0, 1]));
const up = cross(right, forward);
const lenses = {
  tall: { zoom: 44 / 36, shiftX: -0.041, shiftY: 0.06 },
  wide: { zoom: 1, shiftX: 0, shiftY: 0.03 },
} as const;

/** The camera of the pictures, so every drawn line sits on the real roof. */
export function createRoof(form: Form, width: number, height: number) {
  const { zoom, shiftX, shiftY } = lenses[form];

  function project(point: Vector): Point {
    const away = minus(point, eye);
    const depth = dot(away, forward);
    return [
      width / 2 + (zoom * width * dot(away, right)) / depth - shiftX * width,
      height / 2 - (zoom * width * dot(away, up)) / depth + shiftY * width,
    ];
  }

  /** Metres along the roof, metres up the slope, metres above the metal sheet. */
  function at(x: number, s: number, above = 0) {
    return project([x, -2.877 + 0.7549 * s - 0.6558 * above, 5.624 + 0.6558 * s + 0.7549 * above]);
  }

  function rectangle(x: number, s: number, halfWidth: number, halfLength: number, above = 0) {
    return [
      at(x - halfWidth, s - halfLength, above),
      at(x + halfWidth, s - halfLength, above),
      at(x + halfWidth, s + halfLength, above),
      at(x - halfWidth, s + halfLength, above),
    ] as const;
  }

  // Panels at the edge of the field also take the end clamps of the picture.
  function cutout({ x, s, row, column }: Panel) {
    const left = x - 0.576 - (column === 12 ? 0.5 : 0);
    const end = x + 0.576 + (column === 0 ? 0.34 : 0);
    const bottom = s - 1.148 - (row === 0 ? 0.42 : 0);
    const top = s + 1.148 + (row === 1 ? 0.16 : 0);
    return [at(left, bottom), at(end, bottom), at(end, top, 0.12), at(left, top, 0.12)] as const;
  }

  const cells = panels.flatMap(({ x, s }) =>
    Array.from({ length: cellsPerPanel }, (_, cell) =>
      rectangle(
        x - 0.425 + Math.floor(cell / cellsUp) * 0.2835,
        s - 0.976 + (cell % cellsUp) * 0.3254,
        0.1425,
        0.1635,
        0.02,
      ),
    ),
  );

  return { at, rectangle, cutout, cells };
}
export type Roof = ReturnType<typeof createRoof>;

/** The dots of the laser scan. The same seed gives the same dots on every visit. */
export function scanDots(roof: Roof) {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 3600 }, () => {
    const x = mix(-7.7, 7.7, random());
    const s = mix(-2.55, 3.65, random());
    return {
      point: roof.at(x, s, 0.03 + 0.05 * random()),
      delay: (7.9 - x) / 15.8 + 0.12 * random(),
    };
  });
}
