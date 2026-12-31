'use client';
import type { DesignSignKind, DrawingReader, StepInHand } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { SignPage } from './approval-view';
import type { SheetsTab } from './drawings-view';
import type { ProgramsShown } from './programs-view';

/**
 * A tab of sheets with its list, one sheet of the set, the page that prints the papers of the design, or the page of
 * its files for other programs, with the one behind it for the numbers that PVsyst wants.
 */
export type SheetsWindowAt =
  | {
      readonly tab: SheetsTab;
      readonly sheet: number | null;
      readonly reader: null;
      readonly programs?: never;
    }
  | {
      readonly tab: SheetsTab;
      readonly sheet: null;
      readonly reader: DrawingReader;
      readonly programs?: never;
    }
  | {
      readonly tab: 'drawings';
      readonly sheet: null;
      readonly reader: null;
      readonly programs: ProgramsShown['page'];
    };

/**
 * What stands open over the result: the BOM, the energy of a year, drawings, or the signs at one of their pages.
 * `sheet`: the drawing that is open over it, by its place in the set, from 0. `reader`: who the papers of the design
 * are printed for, with that page open. `roof`: the building whose certificate is filled, by one of its roofs; `from`: the page that
 * it was opened from.
 */
export type ResultWindowAt =
  | { readonly tab: 'bom' }
  | { readonly tab: 'energy' }
  | SheetsWindowAt
  | {
      readonly tab: 'approval';
      readonly kind: DesignSignKind;
      readonly page: 'sign';
      readonly sheet: number | null;
    }
  | {
      readonly tab: 'approval';
      readonly kind: DesignSignKind;
      readonly page: 'stands' | 'list';
    }
  | {
      readonly tab: 'approval';
      readonly kind: DesignSignKind;
      readonly page: 'back' | 'ask' | 'returned' | 'built';
    }
  | {
      readonly tab: 'approval';
      readonly kind: DesignSignKind;
      readonly page: 'roof';
      readonly roof: string;
      readonly from: 'stands' | 'list';
    };

export const sheetsWindowOf = ({ at }: Pick<ResultWindow, 'at'>): SheetsWindowAt | null =>
  at?.tab === 'drawings' || at?.tab === 'fabrication' ? at : null;

/** The signs at one of their pages, with nothing open over it. */
export const approvalAt = (kind: DesignSignKind, page: SignPage): ResultWindowAt =>
  page === 'sign' ? { tab: 'approval', kind, page, sheet: null } : { tab: 'approval', kind, page };

/** The pages of the signs' window that have the roof certificates on them, and the form of one. */
type RoofWindowAt = Extract<ResultWindowAt, { page: 'stands' | 'list' | 'roof' }>;
export const roofWindowOf = ({ at }: Pick<ResultWindow, 'at'>): RoofWindowAt | null =>
  at?.tab === 'approval' && (at.page === 'stands' || at.page === 'list' || at.page === 'roof')
    ? at
    : null;

/** The page that says what the drawings are for, and what changed on the site. */
export const isBuiltPage = ({ at }: Pick<ResultWindow, 'at'>): boolean =>
  at?.tab === 'approval' && at.page === 'built';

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
