import type { RoofPaper, RoofPaperWrite } from '@raylinea/contracts';
import type { DrawingWords, HouseSaid } from '@raylinea/domain';
import type { PaperOut, PaperTaker } from './bom-papers-view';

/**
 * The roof certificates of a design, as the signs' window shows them: a form for each building, and its paper. The page
 * that prints the papers of a design lists them too.
 */

/** A building with tables on it, as the design stands now, and the certificate it has. */
export interface RoofHouse {
  /** One of its roofs: it names the building. */
  readonly roof: string;
  readonly roofIds: readonly string[];
  readonly place: RoofPaper['house'];
  /** What stands on it, in the reader's words. */
  readonly said: HouseSaid;
  /** Its newest certificate; `null`: it has none. */
  readonly newest: RoofPaper | null;
  /** The design changed since that one was made: what the engineer said then is not of this roof any more. */
  readonly changed: boolean;
}

/** What the engineer says of themself and of the roof; what stays empty is for a pen. */
export type RoofPaperWritten = Pick<RoofPaperWrite, 'words' | 'signer' | 'signedFileId'>;

/** What a certificate is made of: a building as it stood at the press, and what is written in its form. */
export interface RoofPaperOf {
  readonly house: Pick<RoofHouse, 'roof' | 'roofIds' | 'said'>;
  readonly written: RoofPaperWritten;
}

/** One press: for the certificate on the screen, or for its file. */
export type RoofPaperAsk =
  /** `keep`: it is made and kept, and nothing is shown of it. */
  | { readonly use: 'look'; readonly of: RoofPaperOf; readonly keep: boolean }
  /** `of` is `null`: the press is for the paper in sight. */
  | { readonly use: 'save' | 'send'; readonly of: RoofPaperOf | null };

export interface RoofPapersShown {
  /** Works the buildings out in the words given; `null` until the steps before are worked out, and with none to show. */
  readonly houses: ((words: DrawingWords) => readonly RoofHouse[]) | null;
  /** The building whose form stands open, by one of its roofs. */
  readonly open: string | null;
  /** The certificate that this form goes on from: the newest as it opened, or the one that was made in it since. */
  readonly stands: RoofPaper | null;
  /** The steel could not be worked out, so nobody knows what the buildings carry. */
  readonly failed: boolean;
  /** Something the form shows is still worked out, or still asked of the place. */
  readonly coming: boolean;
  /** The certificates that were made could not be read, or the device is offline: reads them again. */
  readonly again: (() => void) | null;
  /** Whose house it is, and where. */
  readonly place: string;
}

export interface RoofPapersScreen {
  /** `null`: no window that has them stands open. */
  readonly shown: RoofPapersShown | null;
  /** The paper on the screen, over the window; `null`: there is none. */
  readonly paper: RoofPaper | null;
  /** Where the last press stands. */
  readonly out: PaperOut<RoofPaperAsk>;
  readonly moves: {
    readonly toForm: (house: RoofHouse) => void;
    /** A certificate as it was made. */
    readonly see: (paper: RoofPaper) => void;
    /** A press while one is out does nothing. */
    readonly take: (ask: RoofPaperAsk, hands: PaperTaker) => void;
    readonly close: () => void;
  };
}
