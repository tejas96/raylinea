'use client';
import { panelsInRows, type RoofFacts, rowsHeldWrong, type StudioDocument } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { RowsHeldView } from './rows-held-view';
import { useStableMoves } from './stable-moves';

/**
 * The rows held in a way their roof does not take, as a roof made of something else leaves them: read
 * off the design alone, with no steel made. The Roof step's foot says them while they stand so, until ×
 * is pressed; `rows` is how many, for the Result step's note.
 */
export function useRowsHeld(input: {
  /** The Roof step is in hand. */
  readonly here: boolean;
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly look: () => void;
}): { readonly view: RowsHeldView | null; readonly rows: number } {
  const { here, document, facts } = input;
  const wrong = useMemo(
    () => (document === null ? [] : rowsHeldWrong(document, facts)),
    [document, facts],
  );
  const key = wrong.map((row) => `${row.id}:${row.hold}`).join('|');
  const [seen, setSeen] = useState('');
  if (key === '' && seen !== '') setSeen('');
  const moves = useStableMoves({ look: input.look, seen: () => setSeen(key) });
  const [first] = wrong;
  const hold = wrong.every((row) => row.hold === first?.hold) ? (first?.hold ?? null) : null;
  const panels = panelsInRows(wrong);
  const said = here && panels > 0 && key !== seen;
  const view = useMemo(
    () => (said ? { hold, panels, ...moves } : null),
    [said, hold, panels, moves],
  );
  return { view, rows: wrong.length };
}
