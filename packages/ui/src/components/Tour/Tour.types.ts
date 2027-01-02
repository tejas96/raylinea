import type { TranslatedText } from '@raylinea/contracts';

export interface TourStep {
  readonly key: string;
  /**
   * The parts of the screen it shows, by their `data-tour`: the first one in view. With none in view the
   * step is left out.
   */
  readonly places: readonly string[];
  readonly title: TranslatedText;
  readonly text: TranslatedText;
}

/** **A short walk over the real screen**: each step points at one part and says what it is for. */
export interface TourProps {
  readonly open: boolean;
  readonly steps: readonly TourStep[];
  readonly next: TranslatedText;
  readonly skip: TranslatedText;
  /** On the last step, in place of `next`. */
  readonly done: TranslatedText;
  /** At its end, by "skip", Escape or a press outside. */
  readonly onEnd: () => void;
}
