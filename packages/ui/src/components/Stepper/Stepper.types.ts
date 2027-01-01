import type { TranslatedText } from '@raylinea/contracts';
import type { FocusAfter } from '../../primitives/FocusAfter';

export interface StepperStep<Key extends string = string> {
  readonly key: Key;
  readonly label: TranslatedText;
  /** One short fact under it: the day it was done, who has it now. */
  readonly fact?: string;
}

export interface StepperWords {
  /** How each step stands, said after its name: what is drawn by its mark alone. */
  readonly done: TranslatedText;
  readonly now: TranslatedText;
  readonly later: TranslatedText;
}

/** The step gone back to is pressed no more, so the keyboard goes to what that step asks. */
export interface StepperBack<Key extends string = string> {
  readonly onStep: (key: Key) => void;
  readonly focusAfter: FocusAfter;
}

/**
 * **A way that is walked in order**: a project from its survey to the day it makes power, or a long
 * form. It is drawn as a wire: what is done carries the current up to where the work stands.
 */
export interface StepperProps<Key extends string = string> {
  /** What is walked, said and not drawn. */
  readonly label: TranslatedText;
  readonly steps: readonly StepperStep<Key>[];
  /** The step the work stands at; `null` once all of them are done. */
  readonly at: Key | null;
  /** The way back to a step that is done. Without it nothing is pressed. */
  readonly back?: StepperBack<Key>;
  readonly words: StepperWords;
}
