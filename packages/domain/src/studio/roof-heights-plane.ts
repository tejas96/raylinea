import type { GroundPoint } from './ground';

/** The flat plane through points of a roof and their heights: what one face stands on. */
export interface FittedPlane {
  readonly at: (point: GroundPoint) => number;
  /** The rise for each metre east, and for each metre north. */
  readonly east: number;
  readonly north: number;
}

/** The plane that fits points with heights best; `null` for fewer than three, or three in a line. */
export function planeThrough(
  points: readonly { point: GroundPoint; up: number }[],
): FittedPlane | null {
  const origin = points[0]?.point;
  if (origin === undefined || points.length < 3) return null;
  // The normal equations of up = a + b·x + c·y, x and y measured from the first point.
  const m = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const v = [0, 0, 0];
  for (const { point, up } of points) {
    const row = [1, point.east - origin.east, point.north - origin.north];
    for (let i = 0; i < 3; i++) {
      v[i] = (v[i] as number) + (row[i] as number) * up;
      for (let j = 0; j < 3; j++)
        (m[i] as number[])[j] =
          ((m[i] as number[])[j] as number) + (row[i] as number) * (row[j] as number);
    }
  }
  const det = (q: number[][]) =>
    (q[0]?.[0] as number) *
      ((q[1]?.[1] as number) * (q[2]?.[2] as number) -
        (q[1]?.[2] as number) * (q[2]?.[1] as number)) -
    (q[0]?.[1] as number) *
      ((q[1]?.[0] as number) * (q[2]?.[2] as number) -
        (q[1]?.[2] as number) * (q[2]?.[0] as number)) +
    (q[0]?.[2] as number) *
      ((q[1]?.[0] as number) * (q[2]?.[1] as number) -
        (q[1]?.[1] as number) * (q[2]?.[0] as number));
  const whole = det(m);
  if (Math.abs(whole) < 1e-9) return null;
  const [a, b, c] = [0, 1, 2].map(
    (k) =>
      det(m.map((row, i) => row.map((each, j) => (j === k ? (v[i] as number) : each)))) / whole,
  ) as [number, number, number];
  return {
    at: (point) => a + b * (point.east - origin.east) + c * (point.north - origin.north),
    east: b,
    north: c,
  };
}
