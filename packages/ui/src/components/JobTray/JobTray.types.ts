import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { OperationProgressProps } from '../OperationProgress/OperationProgress.types';

/**
 * One piece of work the person walked away from. It is `OperationProgress`'s own spec — the two
 * components share one job object, so a watched computation promoted to a background job is the
 * same object in both — plus the two things a tray requires: an id and a destination.
 */
export interface BackgroundJob extends Omit<OperationProgressProps, 'label' | 'size' | 'style'> {
  id: string | number;
  /** The work, named — "Importing leads · Nashik list.csv". */
  label: TranslatedText;
  /**
   * **Where the finished thing is, as a real control.** A job you left is unreachable without one:
   * the finished import "produces a report naming every rejected row and why", and
   * *"the person is told where it got to"* is a place, not a sentence.
   */
  destination?: ReactNode;
}

/**
 * **Work you walked away from, and the one place it lives** (`importing-progress`).
 *
 * **It is shell furniture, which is why it sits beside the bell.** The bell says *something
 * happened while you were elsewhere*; this says *something is still happening while you are
 * elsewhere*. `AppHeader` and `MobileTopBar` take it in a `jobs` slot, before the bell, so it
 * survives every navigation — the whole point being that it outlives the screen that started the
 * work.
 *
 * Each tray row renders as an `OperationProgress` at `size="inline"`, so stage narration and the
 * honest-cancel rule are inherited rather than restated.
 *
 * Renders **nothing** with no jobs. A tray with nothing in it is chrome.
 */
/** What the tray's trigger says, in the reader's language. */
export interface JobTrayWords {
  /** The trigger's spoken name: the tray, then what it holds — "Background work, 2 running". */
  readonly trigger: (label: TranslatedText, summary: string) => TranslatedText;
  /** "2 running". */
  readonly running: (count: number) => TranslatedText;
  /** "1 failed". */
  readonly failed: (count: number) => TranslatedText;
  /** "1 finished". */
  readonly finished: (count: number) => TranslatedText;
}

/** A tray with no way to clear it. */
interface JobTrayKept {
  onClear?: undefined;
  clearLabel?: undefined;
}

/** A tray that clears its finished and failed jobs. */
interface JobTrayClearable {
  /** Clears the finished and failed jobs. The control appears only when there are some. */
  onClear: () => void;
  clearLabel: TranslatedText;
}

interface JobTrayOwnProps {
  /**
   * Every job the person has left running, plus the finished ones they have not opened yet. A
   * finished job **stays** until it is opened or cleared — the opposite of `Toast`'s rule, and the
   * reason a `Toast` could not carry this: the person who walked away is by definition not watching
   * the moment it lands.
   */
  jobs: BackgroundJob[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Accessible name and the panel's overline — "Background work". */
  label: TranslatedText;
  /** The trigger's summary and its spoken name. */
  words: JobTrayWords;
  align?: 'right' | 'left';
}

export type JobTrayProps = JobTrayOwnProps & (JobTrayKept | JobTrayClearable);

/** The one line the shell can say, because the trigger is 44px of top bar, not a panel. */
export interface JobTraySummary {
  /** A count alone — a figure, no word — when nothing is running, failed or finished. */
  words: TranslatedText | string;
  /** Something is still running: the trigger shows the travelling rail, not a clock. */
  busy: boolean;
  /** The tone of the resting state, where there is one. Never a raw colour. */
  tone?: 'warning' | 'success';
}
