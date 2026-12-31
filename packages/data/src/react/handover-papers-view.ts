import type { HandoverPaper } from '@raylinea/contracts';
import type { HandoverPaperKind } from '@raylinea/domain';
import type { PaperOut, PaperTaker } from './bom-papers-view';

/** The papers that go with a plant once it is built, as the page *After the build* shows them. */

/** One press for one of them. `look`: on the screen. */
export interface HandoverPaperAsk {
  readonly what: HandoverPaperKind;
  readonly use: 'look' | 'save' | 'send';
}

export interface HandoverPaperScreen {
  /** The paper on the screen, over the window; `null`: there is none. */
  readonly shown: HandoverPaper | null;
  /** Where the last press stands. */
  readonly out: PaperOut<HandoverPaperAsk>;
  readonly moves: {
    /** The paper in sight is the one that is saved. A press for another paper lets go of the one that is still made. */
    readonly take: (ask: HandoverPaperAsk, hands: PaperTaker) => void;
    readonly close: () => void;
  };
}
