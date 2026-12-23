/**
 * The sun a panel keeps, on the sun's colours: full sun is the bright end, and what a
 * roof never keeps in a place worth a panel is the dark one.
 */

/** The share of its sun the dark end stands for; the bright end is all of it. */
export const SUN_RAMP_FROM = 0.65;

export const sunOnRamp = (share: number): number =>
  Math.min(1, Math.max(0, (share - SUN_RAMP_FROM) / (1 - SUN_RAMP_FROM)));
