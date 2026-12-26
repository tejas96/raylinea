'use client';
import {
  footAsker,
  type PanelsFoot,
  type PanelsStepEvent,
  type PanelsStepState,
  type StudioDocument,
} from '@raylinea/domain';
import { useEffect, useRef, useState } from 'react';

/** The card waits for the step to come back, and the roof it lays still stands. */
export const cardWaits = ({ waits, card }: PanelsStepState, document: StudioDocument | null) =>
  waits && (card.on === null || document?.roofs.some(({ id }) => id === card.on) === true);

/**
 * What stands open as the Panels step is taken in hand: the rod the Structure step asked for, the card
 * it was left with, a finished offer where the design has no panel yet, its question where some panels no
 * longer fit, else nothing.
 */
export function usePanelsOpening(input: {
  readonly here: boolean;
  readonly editable: boolean;
  readonly empty: boolean;
  /** How many placed panels no longer fit, and whether the question over them stands open. */
  readonly cuts: number;
  readonly asksCut: boolean;
  readonly foot: PanelsFoot | null;
  /** A row is in the person's hand. */
  readonly inHand: boolean;
  /** The step was left with its card open. */
  readonly waits: boolean;
  readonly dispatch: (event: PanelsStepEvent) => void;
}): void {
  const { here, editable, empty, cuts, asksCut, foot, inHand, waits, dispatch } = input;
  const isCut = cuts > 0;
  const asked = footAsker(foot) !== null;
  const opened = useRef(false);
  useEffect(() => {
    const first = here && !opened.current;
    opened.current = here;
    if (!first || !editable || asked) return;
    if (waits && !isCut) dispatch({ type: 'card_back' });
    else if (empty) dispatch({ type: 'open_card', on: null });
    else if (isCut) dispatch({ type: 'open_cut' });
  }, [here, editable, empty, isCut, waits, asked, dispatch]);
  // A new cut while the step is in hand — an area kept free or a rod put where panels stand, a panel's
  // newer size, an Undo — opens the question at once, where nothing else is in the person's hand.
  const asks = here && editable && (foot?.kind === 'draw' || (foot === null && !inHand));
  const before = useRef(cuts);
  useEffect(() => {
    if (asks && cuts > before.current) dispatch({ type: 'open_cut' });
    before.current = cuts;
  }, [asks, cuts, dispatch]);
  // Answered, or taken back with Undo: the question closes with the last panel it asked of.
  useEffect(() => {
    if (asksCut && !isCut) dispatch({ type: 'close' });
  }, [asksCut, isCut, dispatch]);
  // The last row deleted, or taken back with Undo: the box that picks rows and their list close with it.
  const ofRows = foot?.kind === 'many' || foot?.kind === 'rows';
  useEffect(() => {
    if (ofRows && empty) dispatch({ type: 'close' });
  }, [ofRows, empty, dispatch]);
}

/**
 * Another step's note that panels no longer fit: it stands while their number is not the one the
 * person saw last, here or on the note itself.
 */
export function useCutSeen(here: boolean, count: number) {
  const [seen, setSeen] = useState(0);
  const known = here || count === 0 ? count : seen;
  if (known !== seen) setSeen(known);
  return { note: !here && count > 0 && count !== known, see: () => setSeen(count) };
}
