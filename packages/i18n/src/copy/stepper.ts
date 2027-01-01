/** How a step stands, said after its name (`packages/ui`'s `StepperWords`). */
import type { Translator } from '../runtime';

const STEPPER = {
  done: /*i18n*/ { id: 'Done' },
  now: /*i18n*/ { id: 'In progress' },
  later: /*i18n*/ { id: 'Not started' },
} as const;

export function stepperWords(t: Translator['t']) {
  return { done: t(STEPPER.done), now: t(STEPPER.now), later: t(STEPPER.later) };
}
