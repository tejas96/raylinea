import type { DrawingsAbout, DrawingsPart } from '@raylinea/contracts';
import type { DrawingHeadSaid, DrawingWords, DrawnSheet } from '@raylinea/domain';
import type { ResultNote } from './result-note-view';

/** The drawings of the design as they stand now: made on this device from what the steps worked out. */

export interface DrawingsShown {
  /** The sheet that stands open, by its place in the set from 0; `null`: none. */
  readonly sheet: number | null;
  readonly about: DrawingsAbout;
  readonly logoUrl: string | null;
  /** The steps' own words of what is not done or not right. */
  readonly notes: readonly ResultNote[];
  /** Something the sheets show is still worked out, or still asked of the place. */
  readonly coming: boolean;
  /** What of the sheets could not be read; `canRetry`: reading it again may help, and else it comes by itself. */
  readonly unread: readonly DrawingsPart[];
  readonly canRetry: boolean;
  /** Makes every sheet of the set in the words given; `null` until the steps before are worked out. */
  readonly draw: ((head: DrawingHeadSaid, words: DrawingWords) => readonly DrawnSheet[]) | null;
}

export interface DrawingsScreen {
  /** `null`: the window is closed. */
  readonly shown: DrawingsShown | null;
  readonly moves: {
    readonly open: () => void;
    readonly toSheet: (sheet: number) => void;
    readonly closeSheet: () => void;
    /** What could not be read is read again. */
    readonly readAgain: () => void;
  };
}
