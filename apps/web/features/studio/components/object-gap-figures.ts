import type { ObjectLengthInScene } from './objects-bar-note';

/**
 * Where a gap's figure stands on the screen (frames 7 and 10): out along its line, clear
 * of the thing's edge, of the first figure and of the turn knob.
 */

/** A gap's figure stands at least this far out from the thing's edge. */
const LABEL_OUT_M = 1;
/** Two figures closer than this on the screen, across or down, would cover each other. */
const LABEL_CLEAR_PX = { across: 64, down: 28 } as const;
/** A figure and the turn knob closer than this would cover each other: half of each, across or down. */
const KNOB_CLEAR_PX = { across: 56, down: 30 } as const;
/**
 * A gap's figure stands at least this far out from the thing's edge on the screen too: past the
 * magnet's reach (12 px) and the figure's own half width, so the copy pulled flush to a wall never
 * puts a figure under the pointer, where a click meant to place it would type the gap instead.
 */
const LABEL_OUT_PX = 44;

/** The figure pushed out from the edge along its own line until it stands `LABEL_OUT_PX` clear. */
export function outFrom(edge: readonly [number, number], at: readonly [number, number]) {
  const dx = at[0] - edge[0];
  const dy = at[1] - edge[1];
  const far = Math.hypot(dx, dy);
  if (far >= LABEL_OUT_PX || far < 1) return at;
  return [edge[0] + (dx / far) * LABEL_OUT_PX, edge[1] + (dy / far) * LABEL_OUT_PX] as const;
}

/**
 * A figure stands clear of what is already on the screen — the first figure, the turn knob: where
 * they would cover each other it is pushed out the way it already lies from it, just far enough.
 */
export function clearOf(
  first: readonly [number, number],
  at: readonly [number, number],
  clear: { readonly across: number; readonly down: number } = LABEL_CLEAR_PX,
): [number, number] {
  const dx = at[0] - first[0];
  const dy = at[1] - first[1];
  if (Math.abs(dx) >= clear.across || Math.abs(dy) >= clear.down) return [at[0], at[1]];
  const far = Math.hypot(dx, dy);
  const [ux, uy] = far < 1 ? [0, 1] : [dx / far, dy / far];
  const reach = Math.min(
    ux === 0 ? Number.POSITIVE_INFINITY : clear.across / Math.abs(ux),
    uy === 0 ? Number.POSITIVE_INFINITY : clear.down / Math.abs(uy),
  );
  return [first[0] + ux * reach, first[1] + uy * reach];
}

/**
 * Where a gap's figure stands in the scene: half way along its line, and never nearer the thing than
 * a metre — two short gaps at a corner keep their figures apart, each out the way it measures. The
 * Objects layer keeps the bar clear of it (`ObjectsFollower`).
 */
export function figureOf(
  length: Pick<ObjectLengthInScene, 'from' | 'way' | 'metres'>,
  up: number,
): [number, number, number] {
  const out = Math.max(length.metres / 2, LABEL_OUT_M);
  return [
    length.from.east + length.way.east * out,
    up,
    -(length.from.north + length.way.north * out),
  ];
}

/** A figure the turn knob would cover, pushed out from under it. */
export const clearOfKnob = (
  knob: { readonly x: number; readonly y: number },
  at: readonly [number, number],
) => clearOf([knob.x, knob.y], at, KNOB_CLEAR_PX);
