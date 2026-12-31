'use client';
import type { DesignSignKind, StepInHand } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { SignPage } from './approval-view';

/**
 * What stands open over the result: the BOM, the energy of a year, the drawings, with the one of them that is
 * open by its place in the set, from 0, or the signs at one of their pages.
 */
export type ResultWindowAt =
  | { readonly tab: 'bom' }
  | { readonly tab: 'energy' }
  | { readonly tab: 'drawings'; readonly sheet: number | null }
  | { readonly tab: 'approval'; readonly kind: DesignSignKind; readonly page: SignPage };

export interface ResultWindow {
  readonly at: ResultWindowAt | null;
  readonly to: (at: ResultWindowAt | null) => void;
}

/**
 * The window of the Result step, held over the steps before it: the steel and the wiring say what is to check
 * while the signs stand open. Another step in hand closes it.
 */
export function useResultWindow(step: StepInHand): ResultWindow {
  const [at, setAt] = useState<ResultWindowAt | null>(null);
  const here = step === 'result';
  if (!here && at !== null) setAt(null);
  return useMemo(() => ({ at: here ? at : null, to: setAt }), [here, at]);
}
