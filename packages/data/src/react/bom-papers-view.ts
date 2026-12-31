import type { BomPaper, BomPaperWrite, PaperFile } from '@raylinea/contracts';
import type { BomReader, BoughtBom, PaperReader, ProgramFile, ShownBom } from '@raylinea/domain';
import type { ResultNote } from './result-note-view';

/** The BOM on paper, as its window shows it: what a paper is asked for, the paper itself, and its files. */

/** What a paper of the BOM is asked for with. */
export type PaperOf = Pick<BomPaperWrite, 'reader' | 'size' | 'withRates'>;
/** What a person picks of a paper in the BOM's own window. */
export interface PaperChoice extends PaperOf {
  readonly reader: BomReader;
}

/**
 * What a press asks of a paper. `look`: on the screen; `save` and `send`: its PDF. Of the BOM alone, `excel`: the
 * office's list; of the drawings alone, `dxf`: all of them as a CAD file, `png`: the picture of one, and the design as a
 * file for another program.
 */
export type PaperUse = 'look' | 'save' | 'send' | 'excel' | 'dxf' | 'png' | ProgramFile;

/** One press for a paper of the BOM; `excel` is asked for at the foot of the list. */
export interface PaperAsk extends PaperChoice {
  readonly use: Exclude<PaperUse, 'dxf' | 'png' | ProgramFile>;
}

export type PaperTrouble =
  /** The design, or what its list holds, is another than the paper would be of. */
  | 'moved_on'
  /** Another person made a newer one, which this press never saw. */
  | 'newer'
  /** What is drawn is not saved, and a paper is of a design that is. */
  | 'unsaved'
  /** Nor is what was told of the site beside the paper, and the paper says it. */
  | 'site_unsaved'
  /** The set of this reader waits for a sign. */
  | 'not_signed'
  /** The design keeps no pictures of its 3D yet, and this person may not keep any. */
  | 'no_views'
  /** And their company takes no new file now. */
  | 'no_uploads'
  /** The file is still being made. */
  | 'late'
  | 'offline'
  | 'failed';

/** Where the last press stands. */
export type PaperOut<Ask = PaperAsk> =
  | { readonly kind: 'idle' }
  | { readonly kind: 'making'; readonly ask: Ask }
  /** The file is there, and the device hands it on only at a press: the next one does. */
  | { readonly kind: 'made'; readonly ask: Ask }
  | { readonly kind: 'failed'; readonly ask: Ask; readonly why: PaperTrouble };

export interface BomPapers {
  /** For these the list has nothing to put on a paper. */
  readonly empty: ReadonlySet<PaperReader>;
  /** The paper on the screen, over the card that asked for it. */
  readonly shown: BomPaper | null;
  /** The last press in the card, or on its paper; and the last one at the foot of the list. */
  readonly card: PaperOut;
  readonly foot: PaperOut;
}

/** What a paper is written from: the whole list, whatever part of it is in sight, and the save it is of. */
export interface BomPaperFrom extends PaperOf, Readonly<Pick<BomPaperWrite, 'version' | 'kw'>> {
  readonly bom: ShownBom;
  readonly bought: BoughtBom;
  readonly notes: readonly ResultNote[];
}

/** What only the page can do of a paper's file: it has the device. */
export interface PaperTaker {
  /**
   * The device takes the file: it saves it, or sends it on. The answer is what the next press does, where the
   * device wants one of its own for this file; else `null`. `refused`, also after that answer: the device heard
   * only then that no file came from the address.
   */
  take(
    file: PaperFile,
    signal: AbortSignal,
    refused: () => void,
  ): Promise<(() => Promise<void>) | null>;
}

/** And of the BOM's own: the page has the words too. */
export interface PaperHands extends PaperTaker {
  /** The list said in the papers' language. */
  write(from: BomPaperFrom): Promise<BomPaperWrite>;
}

export interface BomPaperMoves {
  /** A press while one is out in that place does nothing. */
  readonly takePaper: (ask: PaperAsk, hands: PaperHands) => void;
  /** Away with the paper on the screen; its card stays. */
  readonly closePaper: () => void;
}
