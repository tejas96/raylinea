import type { TranslatedText } from '@raylinea/contracts';
import type { PlantState, WayPart } from '@raylinea/domain';

/** What is known of one part of the way: the day it was done, the money that was decided there. */
export interface WayFact {
  readonly said: string;
  /** It took longer than usual: the words then say by how much. */
  readonly isLate?: boolean;
}

export interface WayLineProps {
  /** Where the job stands now. */
  readonly at: WayPart;
  readonly plant?: PlantState;
  /** The job ended here: nothing is drawn or named after it. */
  readonly isLost?: boolean;
  readonly facts?: Partial<Readonly<Record<WayPart, WayFact>>>;
  /** The page of a part that is done or present. A part without one is plain words. */
  readonly pages?: Partial<Readonly<Record<WayPart, string>>>;
  readonly onNavigate?: (href: string) => void;
  /** Whose way it is, for a screen reader. */
  readonly label: TranslatedText;
}

/** The same line in a row of a list, with the name of the part beside it. */
export type WayMarkProps = Pick<WayLineProps, 'at' | 'plant' | 'isLost'>;

/** One part of the way with all jobs that stand there. */
export interface WayCount {
  readonly count: number;
  /** One fact of these jobs: what waits longest, what is worth most. */
  readonly fact?: TranslatedText;
  readonly href: string;
}

export interface CompanyLineProps {
  readonly counts: Readonly<Record<WayPart, WayCount>>;
  /** Whether a plant of the company makes power now. */
  readonly isRunning: boolean;
  readonly onNavigate: (href: string) => void;
  readonly label: TranslatedText;
}

/** One thing of the way into the app. */
export interface StepsLineStep {
  readonly key: string;
  readonly label: TranslatedText;
  readonly isDone: boolean;
}

/** **A few things to do once**, in their order, on the same line that later carries each job. */
export interface StepsLineProps {
  readonly label: TranslatedText;
  readonly steps: readonly StepsLineStep[];
  /** The step in hand, where the roof stands. `null` once all are done. */
  readonly at: string | null;
  /** A press on a step that is not done takes it in hand. */
  readonly onPick: (key: string) => void;
}

/** The line of a page that holds nothing yet: where on the way its records stand. */
export interface EmptyLineProps {
  readonly at: WayPart;
}

/** The line at rest: `done` in ink with the sun up, a day that is worked off; `empty` in grey before it. */
export interface RestLineProps {
  readonly of: 'done' | 'empty';
}

export interface CutProps {
  readonly children: string;
  readonly className: string;
}
