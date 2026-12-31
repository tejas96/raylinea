import type { DrawingsAbout, DrawingsPart } from '@raylinea/contracts';
import type {
  DesignSignKind,
  DrawingHeadSaid,
  DrawingReader,
  DrawingWords,
  DrawnSheet,
  ProgramFile,
  ViewsBarred,
} from '@raylinea/domain';
import type { PaperOut, PaperTaker } from './bom-papers-view';
import type { ResultNote } from './result-note-view';
import type { ViewShots } from './use-house-camera';

/** The drawings of the design as they stand now: made on this device from what the steps worked out. */

/** Where they stand: those of the plant, and those that its steel is made from. */
export type SheetsTab = 'drawings' | 'fabrication';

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
  /** What they say and could not be read: the place, or what the drawings are for. No sign is given on them till then. */
  readonly unread: readonly DrawingsPart[];
}

/** The pictures of the 3D on the sheets, taken by this device of the design as it stands. */
export interface ViewsShown {
  /** Empty until they are taken: their rooms on the sheets stand empty. */
  readonly shots: ViewShots;
  readonly coming: boolean;
  /** They could not be taken, so their sheets are left out: tries once more. `null`: they did not fail. */
  readonly again: (() => void) | null;
}

/**
 * Where the wiring stands for the drawings of it: the design has none, it could not be worked out (`failed`), nothing
 * in it feeds a house yet (`bare`: no inverter), or it does.
 */
export type WiringStands = 'none' | 'failed' | 'bare' | 'feeds';

export interface DrawingsShown extends SheetsShown {
  readonly tab: SheetsTab;
  readonly views: ViewsShown;
  /** The steps' own words of what is not done or not right. */
  readonly notes: readonly ResultNote[];
  readonly wiring: WiringStands;
  /** What of the sheets could not be read; `canRetry`: reading it again may help, and else it comes by itself. */
  readonly unread: readonly DrawingsPart[];
  readonly canRetry: boolean;
  /** The page that stands open over the sheets; `null`: none. */
  readonly page: PrintShown | ProgramsShown | null;
}

/** The page that prints the papers of the design. */
export interface PrintShown {
  readonly at: 'print';
  readonly reader: DrawingReader;
  /** The signs that this reader's drawings wait for, as far as this device knows them. */
  readonly awaits: readonly DesignSignKind[];
}

/** The page of the files for other programs: which of them the design has something for. That of its drawings it always has. */
export interface ProgramsShown {
  readonly at: 'programs';
  /** Anything stands in its 3D. */
  readonly model: boolean;
  /** `no_bars`: its steel is brackets and clamps alone. */
  readonly steel: 'bars' | 'no_bars' | 'none';
}

export interface DrawingsScreen {
  /** `null`: the window is closed. */
  readonly shown: DrawingsShown | null;
  /** The papers that the sign in hand covers; `null`: no sign is being written. */
  readonly signing: SigningShown | null;
  readonly moves: {
    readonly open: (tab: SheetsTab) => void;
    readonly toSheet: (sheet: number) => void;
    readonly closeSheet: () => void;
    /** Opens the page that prints the papers of the design, for the one who reads what stands open. */
    readonly toPrint: () => void;
    /** Picks another reader there. */
    readonly print: (reader: DrawingReader) => void;
    /** Opens the page of the files for other programs. */
    readonly toPrograms: () => void;
    /** From one of the two pages back to the sheets. */
    readonly toSheets: () => void;
    /** What could not be read is read again. */
    readonly readAgain: () => void;
  };
}

/** A file beside their paper: all drawings for a CAD program, the design for another one, or the picture of `sheet`. */
export type DrawingsFile =
  | { readonly use: 'dxf' }
  | { readonly use: ProgramFile }
  | { readonly use: 'png'; readonly sheet: Pick<DrawnSheet, 'code' | 'part' | 'pictures'> };

/** Why a paper has not the 3D views of its set: this device could not keep them, or keeps none. */
export type ViewsLeftOut = 'failed' | ViewsBarred;

/** The files that leave the drawings' own window; their paper leaves with the others (`paper-set-view.ts`). */
export interface DrawingsFilesScreen {
  /** The sheet whose PNG was made without the picture that it has on the screen; `null`: that of none. */
  readonly unpictured: DrawingsFile | null;
  /** The version that the last file is of; `null`: none came since the window opened. */
  readonly version: number | null;
  /** Where the last press stands: it goes on while the page that prints them is open. */
  readonly file: PaperOut<DrawingsFile>;
  /** A press while one is out does nothing. */
  readonly take: (ask: DrawingsFile, hands: PaperTaker) => void;
}
