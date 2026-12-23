import type { TranslatedText } from '@raylinea/contracts';
import type { StepperWords } from '../Stepper/Stepper.types';

/** The flow's name and its three steps, in order; `@raylinea/i18n`'s `signupStepsWords` writes them. */
export interface SignupStepsWords {
  label: TranslatedText;
  steps: readonly [TranslatedText, TranslatedText, TranslatedText];
  /** What the stepper says on its own — its counter and each step's state. */
  stepper: StepperWords;
}

/**
 * Company signup's step header: three steps, gated, because the
 * company details read the verified account and cannot be jumped to before it exists; going back
 * stays open. Under the door's breakpoint, and on the phone, the track and its counter, where
 * 335px holds no step names; from the breakpoint the numbered form with the steps spelled out.
 * The length is also spoken in the number step's body copy, never only here.
 */
export interface SignupStepsProps {
  words: SignupStepsWords;
  /** Zero-based: the number, the code, the company. */
  current: 0 | 1 | 2;
}
