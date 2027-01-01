/**
 * Motion: calm, quick, and never in the way. Durations in ms; under reduced motion each falls to a
 * near-instant change, except `fade`. A spring is Animate UI's own, in the part that plays it.
 */
export const DURATION = {
  /** Opacity alone, and the one duration reduced motion keeps: a fade carries nothing travelling. */
  fade: 120,
  standard: 180,
  emphasised: 280,
  ambient: 500,
  data: 850,
  /** An empty place's line drawing settling in (`EmptyScene`): slow enough to be seen, once. */
  scene: 1200,
} as const;

/** The loops a wait runs, in ms: a skeleton's light passing, and a spinner's turn. */
export const AMBIENT = { shimmer: 1400, spin: 700 } as const;

/** Reduced motion: state still changes, quickly, with nothing travelling — and a fade still fades. */
export const REDUCED_DURATION: Readonly<Record<keyof typeof DURATION, number>> = {
  fade: DURATION.fade,
  standard: 1,
  emphasised: 1,
  ambient: 1,
  data: 1,
  scene: 1,
};

/** Cubic-bezier control points. */
export const EASING = {
  standard: [0.22, 1, 0.36, 1],
  enter: [0.16, 1, 0.3, 1],
  'in-out': [0.65, 0, 0.35, 1],
} as const;

/** How far a pressed control sinks. */
export const PRESS_SCALE = 0.97;

/** A hover's name tip waits this long, so a pointer passing over never flashes one. */
export const TIP_DELAY_MS = 350;

/** How long a toast stays: one that only tells, and one with an act to take. One that needs an answer stays. */
export const TOAST_STAY_MS = { told: 5000, act: 10000 } as const;

/** An easing's four points as CSS and the Web Animations API write them: the one formatter. */
export function cssEasing(points: readonly number[]): string {
  return `cubic-bezier(${points.join(',')})`;
}
