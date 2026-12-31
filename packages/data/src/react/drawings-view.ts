import type { DrawingsAbout, DrawingsPaper, DrawingsPart } from '@raylinea/contracts';
import type { DrawingHeadSaid, DrawingWords, DrawnSheet } from '@raylinea/domain';
import type { PaperOut, PaperTaker } from './bom-papers-view';
import type { ResultNote } from './result-note-view';

/** The drawings of the design as they stand now: made on this device from what the steps worked out. */

export interface DrawingsShown {
  /** The sheet that stands open, by its place in the set from 0; `null`: none. */
  readonly sheet: number | null;
  readonly about: DrawingsAbout;
  readonly logoUrl: string | null;
  /** The steps' own words of what is not done or not right. */
  readonly notes: readonly ResultNote[];
  /** The design has no wiring, so the set has no electrical drawing. */
  readonly noWiring: boolean;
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

/** A file beside the paper's own: all drawings for a CAD program, or the picture of `sheet`. */
export type DrawingsFile =
  | { readonly use: 'dxf' }
  | { readonly use: 'png'; readonly sheet: Pick<DrawnSheet, 'code' | 'part'> };

/** One press for the paper, or for a file of it. `look`: on the screen. */
export type DrawingsPaperAsk = { readonly use: 'look' | 'save' | 'send' } | DrawingsFile;

export interface DrawingsPaperScreen {
  /** The paper on the screen, over the window; `null`: there is none. */
  readonly shown: DrawingsPaper | null;
  /** Where the last press stands. */
  readonly out: PaperOut<DrawingsPaperAsk>;
  readonly moves: {
    /** A press while one is out does nothing. The paper in sight is the one that is saved. */
    readonly take: (ask: DrawingsPaperAsk, hands: PaperTaker) => void;
    readonly close: () => void;
  };
}
