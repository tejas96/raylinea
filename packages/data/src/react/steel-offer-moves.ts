import {
  cardLinesOf,
  type SteelStepEvent,
  type SteelStepState,
  type StepInHand,
  steelPickUsed,
} from '@raylinea/domain';
import type { PanelsCommit } from './panels-commit';
import { type CardSource, cardFactsOf, cardSteelOf } from './steel-card-steels';
import type { SteelMoves, SteelPlace } from './steel-screen-view';

/** The steel card gives up no string. */
const NO_STRINGS: ReadonlySet<never> = new Set();

/**
 * The Structure step's acts: the card's pick and yes, its ×, More and the notes, and
 * the ways on when the maker fails. The yes is one change, one Undo step; nothing else is saved.
 * Made each render and kept stable by the caller (`useStableMoves`), so each reads the newest state.
 */
export function steelOfferMoves(context: {
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly commit: PanelsCommit;
  /** What the card is worked out from, as it stands now. */
  readonly source: () => CardSource;
  readonly hasSteel: () => boolean;
  /**
   * Over steel that stands, *As now* is the card's lead (`SteelChangeView.lead`): the yes keeps the steel
   * as it stands, with the rows taken back on the roofs *Keep the rows I changed* is off on — the steel
   * the card shows for it.
   */
  readonly asNow: () => boolean;
  /** The rows *Keep the rows I changed* is off on: the yes gives up what a hand changed there. */
  readonly given: () => ReadonlySet<string>;
  /** The yes is open on the card as drawn (`SteelCardView.yesState`, after the turn's own rule). */
  readonly yesOpen: () => boolean;
  /** The card stands by itself: the design has no steel yet, and × did not put it aside. */
  readonly cardAlone: () => boolean;
  /** An offer that stands by itself at the foot (the first walkways): its *Not now*; `null` with none. */
  readonly offerAlone: () => (() => void) | null;
  readonly toStep: (step: StepInHand) => boolean;
  readonly openPlace: (place: SteelPlace) => void;
}): Omit<SteelMoves, 'weatherAgain' | 'cardSpan' | 'cardNow' | 'turnRows' | 'turnAgain'> {
  const { dispatch, state } = context;
  const closeCard = () => dispatch({ type: 'card_closed', hasSteel: context.hasSteel() });
  return {
    openCard: () => dispatch({ type: 'open_card' }),
    pick: (line, ready) => dispatch({ type: 'pick', line, ready }),
    pickOwn: (line, own) => dispatch({ type: 'pick_own', line, own }),
    use: () => {
      // The yes writes only steel whose figures are made: a press on a yes not open does nothing.
      if (!context.yesOpen()) return;
      const source = context.source();
      // Worked out again from the newest design, as the card's own steel is: what it showed, it writes.
      const said = { kind: 'given', rows: context.given(), strings: NO_STRINGS } as const;
      const used = context.commit((now) => {
        const lines = cardLinesOf(now, cardFactsOf(source, now));
        const steel = cardSteelOf(now, source, lines, state.picks, context.asNow());
        if (steel === null) return null;
        return steelPickUsed(now, steel, source.formats.panels, lines);
      }, said);
      if (used) dispatch({ type: 'used' });
    },
    closeCard,
    openMore: () => dispatch({ type: 'open_more' }),
    openNotes: () => dispatch({ type: 'open_notes', overCard: context.cardAlone() }),
    close: () => dispatch({ type: 'close' }),
    retry: () => dispatch({ type: 'retry' }),
    goWithout: () => dispatch({ type: 'go_without' }),
    toPanels: () => void context.toStep('panels'),
    openPlace: context.openPlace,
    leave: () => dispatch({ type: 'leave' }),
    back: () => {
      if (state.foot !== null) {
        dispatch({ type: 'close' });
        return true;
      }
      const notNow = context.offerAlone();
      if (notNow !== null) {
        notNow();
        return true;
      }
      // The first card standing alone is an offer: the way back is its ×.
      if (!context.cardAlone()) return false;
      closeCard();
      return true;
    },
  };
}
