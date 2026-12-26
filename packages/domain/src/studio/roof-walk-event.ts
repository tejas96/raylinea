import type { StudioDocument } from './document';
import type { StudioStep } from './steps';
import type { StudioChange } from './studio-change';

/** Undo or Redo as the roof step hears of it, for its bar says what was done; `changes`: how many the design holds then. */
export type RoofWalkEvent =
  /** It would change a later step's work: nothing changes, and the bar says where it waits. */
  | {
      readonly kind: 'walk_waits';
      readonly undone: boolean;
      readonly step: StudioStep;
      readonly changes: number;
    }
  /** With nothing in hand: the design steps back or on. */
  | {
      readonly kind: 'history';
      readonly undone: boolean;
      readonly change: StudioChange;
      /** The step that made the change; `null` for one of the step in hand. Result is always named. */
      readonly step: StudioStep | null;
      readonly changes: number;
      /** The design after the step: the picked roof is found again in it by its id. */
      readonly after: StudioDocument;
    };
