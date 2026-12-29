'use client';
import type { StepPlace, StudioStep } from '@raylinea/domain';
import { useMemo } from 'react';
import type { StepsInHand } from './use-step-in-hand';

/** The steps with how many things each has still to check. */
export function useStepsRail(
  { rail, step }: Pick<StepsInHand, 'rail' | 'step'>,
  {
    roof,
    panels,
    structure,
    wiring,
  }: Readonly<Record<Extract<StudioStep, 'roof' | 'panels' | 'structure' | 'wiring'>, number>>,
): readonly StepPlace[] {
  return useMemo(() => {
    const waiting: Partial<Record<StudioStep, number>> = { roof, panels, structure, wiring };
    return rail.map((place) => {
      const waits = waiting[place.step] ?? 0;
      // In its own step what waits is said at the foot; the steel's dot also stands in the head there.
      const saidThere = place.step === step && place.step !== 'structure';
      return { ...place, toCheck: saidThere ? 0 : waits, done: place.done && waits === 0 };
    });
  }, [rail, step, roof, panels, structure, wiring]);
}
