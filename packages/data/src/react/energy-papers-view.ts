import type { EnergyPaper } from '@raylinea/contracts';
import type { PaperOut, PaperTaker } from './bom-papers-view';

/** A design's year on paper, as the energy window shows it: the paper itself, and its file. */

/** One press for it. `look`: on the screen. */
export interface EnergyPaperAsk {
  readonly use: 'look' | 'save' | 'send';
}

/**
 * Whether the page of the shade is in the paper. `failed`: its pictures were not made, and the next try may make
 * them; `none`: it has no such page, whatever is tried.
 */
export type ShadePage = 'in' | 'failed' | 'none';

export interface EnergyPaperScreen {
  /** The paper on the screen, over the window; `null`: there is none. */
  readonly shown: { readonly paper: EnergyPaper; readonly shade: ShadePage } | null;
  /** Where the last press stands. */
  readonly out: PaperOut<EnergyPaperAsk>;
  readonly moves: {
    /** A press while one is out does nothing. The paper in sight is the one that is saved. */
    readonly take: (ask: EnergyPaperAsk, hands: PaperTaker) => void;
    /** The paper in sight made once more, with its page of the shade. */
    readonly again: () => void;
    readonly close: () => void;
  };
}
