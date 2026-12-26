import type { PanelsFoot, PanelsStepEvent, PanelsStepState, RowHand } from '@raylinea/domain';

/** One step back with the row in hand: its distance, its − and + or its numbers, then the row itself. */
const handBack = (hand: RowHand): PanelsStepEvent => {
  if (hand.typing !== null) return { type: 'row_side', side: null };
  return hand.mode !== 'row' ? { type: 'row_mode', mode: 'row' } : { type: 'pick_row', row: null };
};

/** One step back inside the part on top: a panel's numbers, the phone's search, the card's own pages. */
function footBack(foot: PanelsFoot, card: PanelsStepState['card']): PanelsStepEvent {
  if (foot.kind === 'picker' && foot.picker.page !== 'shelf') {
    return { type: 'picker_page', page: 'shelf' };
  }
  if (foot.kind === 'picker' && foot.picker.searching) return { type: 'search', open: false };
  if (foot.kind === 'card' && card.lines) return { type: 'lines', open: false };
  if (foot.kind === 'card' && card.page === 'more')
    return { type: 'more', open: false, pick: null };
  return { type: 'close' };
}

/** The part on top closes, and one step back inside it or with the row in hand. */
export function footMoves(
  { foot, hand, card }: PanelsStepState,
  here: boolean,
  dispatch: (event: PanelsStepEvent) => void,
  /** Back to the Structure step, where it asked for what is drawn. */
  toStructure: () => void,
) {
  const shut = () => {
    if (foot?.kind === 'draw' && foot.back === 'structure') toStructure();
    else dispatch({ type: 'close' });
  };
  const back = (): boolean => {
    // A sheet of the row in hand closes before the list beside it; picked rows before their box.
    const handFirst =
      hand !== null && (foot === null || hand.mode !== 'row' || foot.kind === 'many');
    const step = handFirst ? handBack(hand) : foot !== null ? footBack(foot, card) : null;
    if (!here || step === null) return false;
    if (step.type === 'close') shut();
    else dispatch(step);
    return true;
  };
  return { close: shut, clear: () => dispatch({ type: 'close' }), back };
}
