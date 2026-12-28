/**
 * The studio's steps, in the order a design is made. The site comes first: its place, name and
 * supply are set before the studio opens, and its step is how a person goes back to change them.
 */
export const STUDIO_STEPS = [
  'site',
  'roof',
  'objects',
  'panels',
  'structure',
  'wiring',
  'result',
] as const;
export type StudioStep = (typeof STUDIO_STEPS)[number];

/** Why a step is locked: it needs a closed roof to stand on. */
export const STEP_LOCKS = ['needs_roof'] as const;
export type StepLock = (typeof STEP_LOCKS)[number];

export interface StepPlace {
  readonly step: StudioStep;
  /** The step in hand. */
  readonly here: boolean;
  /** `null`: the step is open. */
  readonly lock: StepLock | null;
  /** The step a press on it takes in hand; `null` for the site, which is a page of its own. */
  readonly opens: StepInHand | null;
  /** The design holds what this step makes: what the line at the screen's top fills by. The list goes by `done`. */
  readonly made: boolean;
  /**
   * What the list of steps calls done, wherever a person stands: the step's own work is there and nothing in
   * it waits for a look. The objects are done once a thing stands or a later step has its work, for a roof
   * may need none; the result never is, for it is no work of its own.
   */
  readonly done: boolean;
  /** How many of its things a person must look at: roofs to check, panels a change left with no place. */
  readonly toCheck: number;
}

/**
 * The steps a person works in: the roof, what stands on and round it, the panels, the steel under them,
 * the wiring to the meter, then the result, which reads the steps before it and holds what a person changed
 * of its BOM.
 * A place that acts by the step in hand answers for each of them in a
 * `Record<StepInHand, …>`, so a new step does not build until every place has its answer.
 */
export const STEPS_IN_HAND = [
  'roof',
  'objects',
  'panels',
  'structure',
  'wiring',
  'result',
] as const satisfies readonly StudioStep[];
export type StepInHand = (typeof STEPS_IN_HAND)[number];

/** Whether a step is one a person works in, so a press on it opens it: all but the site. */
const isStepInHand = (step: StudioStep): step is StepInHand =>
  (STEPS_IN_HAND as readonly StudioStep[]).includes(step);

const RESULT = 'result' satisfies StepInHand;
/** A design's address that opens it on its result, where its signs stand; both apps read `step` off it. */
export const designResultAddress = (designId: string): string =>
  `designs/${designId}?step=${RESULT}`;

/**
 * The step a design opens on: the last work a person did is what they come back to, also while a roof
 * waits to be checked, which the list of steps says — its wiring, else its steel, else its panels, else
 * its roof. The result only where the address asks for it (`designResultAddress`): nothing in a design says
 * that a person was in it.
 */
export const openingStep = (
  work: Omit<StepWork, 'roofs' | 'things'>,
  asked: string | null,
): StepInHand => {
  if (work.panelRows === 0) return 'roof';
  if (asked === RESULT) return RESULT;
  if (work.strings > 0) return 'wiring';
  return work.steelRows > 0 ? 'structure' : 'panels';
};

/** The steps that live in the 3D view, with the steel drawn under the panels. */
export const showsSteel = (step: StepInHand): boolean =>
  step === 'structure' || step === 'wiring' || step === 'result';

/** What a design holds: its closed roofs, the things on and round them, its rows of panels and of steel, and its strings. */
export interface StepWork {
  readonly roofs: number;
  readonly things: number;
  readonly panelRows: number;
  readonly steelRows: number;
  readonly strings: number;
}

/**
 * Whether the design holds what a step makes. A roof may stand with nothing on it, and the result makes
 * nothing that another step waits for.
 */
const madeIn = (step: StudioStep, { roofs, panelRows, steelRows, strings }: StepWork): boolean => {
  if (step === 'site') return true;
  if (step === 'panels') return panelRows > 0;
  if (step === 'structure') return steelRows > 0;
  if (step === 'wiring') return strings > 0;
  return roofs > 0;
};

/** Whether the step's own work is there, whatever a person still has to look at (`StepPlace.done`). */
const worked = (step: StudioStep, work: StepWork): boolean => {
  const { things, panelRows, steelRows, strings } = work;
  if (step === 'objects') return things + panelRows + steelRows + strings > 0;
  return step !== 'result' && madeIn(step, work);
};

/**
 * The step rail: the site done and always open to change; the roof; and each step after it once a roof is
 * closed — with no panels the last three say so in their own step.
 */
export function stepRail(work: StepWork, inHand: StepInHand = 'roof'): readonly StepPlace[] {
  const roofClosed = work.roofs > 0;
  const here = roofClosed ? inHand : 'roof';
  return STUDIO_STEPS.map((step) => {
    const at = {
      ...{ step, here: step === here, made: madeIn(step, work) },
      ...{ done: worked(step, work), toCheck: 0 },
    };
    if (!isStepInHand(step)) return { ...at, lock: null, opens: null };
    const open = step === 'roof' || roofClosed;
    return { ...at, lock: open ? null : 'needs_roof', opens: step };
  });
}

/**
 * Whether the step in hand shows a step's work: its own and every step's before it, never a later
 * step's — back in the Roof step the roof shows as it was, with no thing the Objects step added.
 * What a later step made is kept, unseen, until that step is opened again.
 */
export function stepShows(here: StudioStep, work: StudioStep): boolean {
  return STUDIO_STEPS.indexOf(work) <= STUDIO_STEPS.indexOf(here);
}
