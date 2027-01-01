/** The sun's colours, the dark end first (`tokens/scene.ts`). */
const STOPS = [
  'var(--scene-sun-1)',
  'var(--scene-sun-2)',
  'var(--scene-sun-3)',
  'var(--scene-sun-4)',
] as const;
const PERCENT = 100;

/** The colour of a share of the sun, from 0 at the dark end to 1 at the bright one, as CSS. */
export function sunColour(at: number): string {
  const place = Math.min(1, Math.max(0, at)) * (STOPS.length - 1);
  const under = Math.min(STOPS.length - 2, Math.floor(place));
  const more = Math.round((place - under) * PERCENT);
  return `color-mix(in srgb, ${STOPS[under + 1]} ${more}%, ${STOPS[under]})`;
}
