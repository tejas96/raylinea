import type { DrawingsAbout, DrawingsPaper, DrawingsPart } from '@raylinea/contracts';
import type {
  DesignSignKind,
  DrawingHeadSaid,
  DrawingReader,
  DrawingWords,
  DrawnSheet,
} from '@raylinea/domain';
import type { PaperOut, PaperTaker } from './bom-papers-view';
import type { ResultNote } from './result-note-view';

/** The drawings of the design as they stand now: made on this device from what the steps worked out. */

/** A set of sheets, and what its frame says. */
export interface SheetsShown {
  /** The sheet that stands open, by its place in the set from 0; `null`: none. */
  readonly sheet: number | null;
  readonly about: DrawingsAbout;
  readonly logoUrl: string | null;
  /** Something the sheets show is still worked out, or still asked of the place. */
  readonly coming: boolean;
  /** Makes every sheet of the set in the words given; `null` until the steps before are worked out. */
  readonly draw: ((head: DrawingHeadSaid, words: DrawingWords) => readonly DrawnSheet[]) | null;
}

export interface SigningShown extends SheetsShown {
  /** They say the wind and the codes of the place, and those could not be read: reads them again. */
  readonly placeAgain: (() => void) | null;
}

export interface DrawingsShown extends SheetsShown {
  /** The steps' own words of what is not done or not right. */
  readonly notes: readonly ResultNote[];
  /** The design has no wiring, so the set has no drawing of it. */
  readonly noWiring: boolean;
  /** What of the sheets could not be read; `canRetry`: reading it again may help, and else it comes by itself. */
  readonly unread: readonly DrawingsPart[];
  readonly canRetry: boolean;
  /**
   * The page that prints them, for this reader; `awaits`: the signs that the reader's set waits for, as far as this
   * device knows them. `null`: it is closed.
   */
  readonly print: {
    readonly reader: DrawingReader;
    readonly awaits: readonly DesignSignKind[];
  } | null;
}

export interface DrawingsScreen {
  /** `null`: the window is closed. */
  readonly shown: DrawingsShown | null;
  /** The papers that the sign in hand covers; `null`: no sign is being written. */
  readonly signing: SigningShown | null;
  readonly moves: {
    readonly open: () => void;
    readonly toSheet: (sheet: number) => void;
    readonly closeSheet: () => void;
    /** Opens the page that prints them, or picks another reader there. */
    readonly print: (reader: DrawingReader) => void;
    readonly closePrint: () => void;
    /** What could not be read is read again. */
    readonly readAgain: () => void;
  };
}

/** A file beside the paper's own: all drawings for a CAD program, or the picture of `sheet`. */
export type DrawingsFile =
  | { readonly use: 'dxf' }
  | { readonly use: 'png'; readonly sheet: Pick<DrawnSheet, 'code' | 'part'> };

/** One press for the paper of a reader. `look`: on the screen. */
export interface DrawingsPrintAsk {
  readonly use: 'look' | 'save' | 'send';
  readonly reader: DrawingReader;
}
export type DrawingsPaperAsk = DrawingsPrintAsk | DrawingsFile;

export interface DrawingsPaperScreen {
  /** The paper on the screen, over the window; `null`: there is none. */
  readonly shown: DrawingsPaper | null;
  /** Where the last press for the paper stands. */
  readonly out: PaperOut<DrawingsPrintAsk>;
  /** And the last one for a file beside it: it goes on while the page that prints them is open. */
  readonly file: PaperOut<DrawingsFile>;
  /** The signs that the server missed as it refused that paper. */
  readonly missing: readonly DesignSignKind[];
  readonly moves: {
    /** A press while one of its kind is out does nothing. The paper in sight is the one that is saved. */
    readonly take: (ask: DrawingsPaperAsk, hands: PaperTaker) => void;
    readonly close: () => void;
  };
}
