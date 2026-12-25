'use client';
import type { StepPlace } from '@raylinea/domain';

type Standing = 'done' | 'here' | 'ahead';

/**
 * Where each step stands: a step before the one in hand is done once the design holds what it makes and
 * nothing in it waits for a look; one passed by with nothing in it is still ahead, as the ones after it are.
 */
export function standingsOf(rail: readonly StepPlace[]): Standing[] {
  const here = rail.findIndex((place) => place.here);
  return rail.map(({ made, toCheck }, at) => {
    if (at === here) return 'here';
    return at < here && made && toCheck === 0 ? 'done' : 'ahead';
  });
}

/**
 * How far the design has come, as one unbroken line along the screen's top edge: filled up to the
 * step in hand, a quiet track after it. One piece a step with no gap between them, so a new step
 * fills its piece forward and the line reads as one. It takes no room and is never pressed.
 */
export function StudioStepLine({ rail }: { rail: readonly StepPlace[] }) {
  return (
    <span className="hg-studio-step-line" aria-hidden="true">
      {standingsOf(rail).map((standing, at) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: one piece a step, in the steps' own order
        <span key={at} className="hg-studio-step-piece" data-standing={standing} />
      ))}
    </span>
  );
}
