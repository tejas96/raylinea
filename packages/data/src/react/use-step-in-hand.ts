'use client';
import {
  openingStep,
  panelsOf,
  type StepInHand,
  type StepPlace,
  type StudioDocument,
  type StudioView,
  showsSteel,
  steelRowCount,
  stepRail,
  stepShows,
} from '@raylinea/domain';
import { useMemo, useState } from 'react';

/** The step a person is in, and what it shows of the steps before it (`stepShows`). */
export interface StepsInHand {
  readonly step: StepInHand;
  readonly setInHand: (step: StepInHand) => void;
  readonly rail: readonly StepPlace[];
  /** The Objects step and every later one show the things; the Roof step shows none. */
  readonly withThings: boolean;
  /** The Panels step and every later one show the panels. */
  readonly withPanels: boolean;
}

/**
 * The step a person is in, held by the studio: each step's view and the site's shade model read it,
 * so a step never shows a later step's work.
 */
export function useStepInHand(document: StudioDocument | null): StepsInHand {
  const roofs = document?.roofs.length ?? 0;
  const panelRows = document === null ? 0 : panelsOf(document).rows.length;
  const steelRows = document === null ? 0 : steelRowCount(document);
  const strings = document?.wiring?.strings.length ?? 0;
  const [inHand, setInHand] = useState<StepInHand | null>(null);
  // Once, as the design is first read: no later change takes a person to another step.
  if (inHand === null && document !== null) {
    setInHand(openingStep({ panelRows, steelRows, strings }));
  }
  // With every roof gone nothing else has a place to stand on: the Roof step is in hand.
  const step: StepInHand = roofs > 0 ? (inHand ?? 'roof') : 'roof';
  const rail = useMemo(
    () => stepRail({ roofs, panelRows, steelRows, strings }, step),
    [roofs, panelRows, steelRows, strings, step],
  );
  return {
    ...{ step, setInHand, rail },
    withThings: stepShows(step, 'objects'),
    withPanels: stepShows(step, 'panels'),
  };
}

/** The view a step starts in: the top view, where 3D waits to be asked; the steel, the wiring and the result live in 3D. */
export const startViewOf = (step: StepInHand): StudioView => (showsSteel(step) ? '3d' : 'top');

/**
 * Into another step: what is open in the step left closes, and the next one starts in its own view
 * (`startViewOf`). `false` where the step stays: a number in hand there still asks.
 */
export function stepTaken(
  steps: Pick<StepsInHand, 'step' | 'setInHand'>,
  leave: Readonly<Record<StepInHand, () => boolean>>,
  toView: (view: StudioView) => void,
): (next: StepInHand) => boolean {
  return (next) => {
    if (next === steps.step || !leave[steps.step]()) return false;
    steps.setInHand(next);
    toView(startViewOf(next));
    return true;
  };
}
