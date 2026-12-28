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
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { StudioHeld } from './kept-change';

/** The step a person is in, and what it shows of the steps before it (`stepShows`). */
export interface StepsInHand {
  readonly step: StepInHand;
  /**
   * The step a change made now belongs to, which Undo names it by: the one in hand, or the one that sent a
   * person here for one thing of its own (the Structure step's lightning arrestor, put on the roof in the Panels step).
   */
  readonly madeIn: StepInHand;
  /** `sentBy`: the step a change made there still belongs to. */
  readonly setInHand: (step: StepInHand, sentBy?: StepInHand) => void;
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
export function useStepInHand(
  document: StudioDocument | null,
  { leftAt, asked }: Pick<StudioHeld, 'leftAt' | 'asked'>,
): StepsInHand {
  const roofs = document?.roofs.length ?? 0;
  const things = document?.objects?.length ?? 0;
  const panelRows = document === null ? 0 : panelsOf(document).rows.length;
  const steelRows = document === null ? 0 : steelRowCount(document);
  const strings = document?.wiring?.strings.length ?? 0;
  const [at, setAt] = useState<{
    readonly step: StepInHand;
    readonly sentBy: StepInHand | null;
  } | null>(null);
  const setInHand = useCallback(
    (step: StepInHand, sentBy?: StepInHand) => setAt({ step, sentBy: sentBy ?? null }),
    [],
  );
  // Once, as the design is first read: no later change takes a person to another step.
  if (at === null && document !== null) {
    // A new pin may have taken the roofs away: then nothing is left of the step a person was in.
    const back = roofs > 0 ? leftAt : null;
    setInHand(back ?? openingStep({ panelRows, steelRows, strings }, asked));
  }
  // With every roof gone nothing else has a place to stand on: the Roof step is in hand.
  const step: StepInHand = roofs > 0 ? (at?.step ?? 'roof') : 'roof';
  const rail = useMemo(
    () => stepRail({ roofs, things, panelRows, steelRows, strings }, step),
    [roofs, things, panelRows, steelRows, strings, step],
  );
  return {
    ...{ step, setInHand, rail },
    madeIn: at?.sentBy ?? step,
    withThings: stepShows(step, 'objects'),
    withPanels: stepShows(step, 'panels'),
  };
}

/** The view a step starts in: the top view, where 3D waits to be asked; the steel, the wiring and the result live in 3D. */
export const startViewOf = (step: StepInHand): StudioView => (showsSteel(step) ? '3d' : 'top');

/** A step that lives in 3D is shown in it, also where a design opens on that step. */
export function useStepIn3d(step: StepInHand, view: StudioView, see: (view: StudioView) => void) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: only as the step is taken in hand
  useEffect(() => {
    if (showsSteel(step) && view === 'top') see('3d');
  }, [step]);
}

/**
 * Into another step: what is open in the step left closes, `left` hears of it, and the next one starts in its
 * own view (`startViewOf`). `false` where the step stays: a number in hand there still asks.
 */
export function stepTaken(
  steps: Pick<StepsInHand, 'step' | 'setInHand'>,
  leave: Readonly<Record<StepInHand, () => boolean>>,
  toView: (view: StudioView) => void,
  left: () => void,
): (next: StepInHand, sentBy?: StepInHand) => boolean {
  return (next, sentBy) => {
    if (next === steps.step || !leave[steps.step]()) return false;
    left();
    steps.setInHand(next, sentBy);
    toView(startViewOf(next));
    return true;
  };
}
