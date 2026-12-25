export type Point = readonly [number, number];
export type Color = readonly [number, number, number];

export function clamp(value: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

/** 0 before `from`, 1 after `to`, with a soft start and end. */
export function smooth(from: number, to: number, value: number) {
  const part = clamp((value - from) / (to - from));
  return part * part * (3 - 2 * part);
}

export function mix(from: number, to: number, part: number) {
  return from + (to - from) * part;
}

/** Reads a list and stops on a wrong index, so a bad picture file never draws a wrong scene. */
export function read<T>(list: ArrayLike<T>, index: number): T {
  const value = list[index];
  if (value === undefined) throw new RangeError(`No item ${index} in a list of ${list.length}`);
  return value;
}
