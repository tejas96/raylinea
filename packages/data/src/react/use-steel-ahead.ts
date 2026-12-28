'use client';
import type { StudioDocument, StudioSteel } from '@raylinea/domain';
import { useMemo } from 'react';
import { PICKED, type SteelKey } from './steel-card-keys';
import { useSettled } from './use-settled';
import { steelChosen } from './use-steel-made';

/**
 * The first card's steel made ahead (§12, the first steel of 10,000 panels): while the step before the
 * Structure step is in hand and its panels stand still a moment, an editor's design with panel rows and
 * no steel has the steel its first card opens on made in the worker, so the card reads a finished one.
 * Only the very same ask reuses it (`useSteelReads`): an old steel never stands as new.
 */

/** The panels stand still this long before the first card's steel is made ahead. */
const AHEAD_STILL_MS = 500;

/**
 * Whether the first card's steel is made ahead now, and what each part of the step is worked out for,
 * here or ahead of it: the card's makers, the card, the steels made.
 */
export function useSteelAhead(
  input: {
    /** The step before the Structure step is in hand. */
    readonly ahead: boolean;
    readonly here: boolean;
    /** Another step draws the design's own steel under the panels: Wiring. */
    readonly shown: boolean;
    /** Another step reads it and draws none of it: the cables go down its legs. */
    readonly counts: boolean;
    readonly document: StudioDocument | null;
    readonly editable: boolean;
  },
  cardShown: boolean,
) {
  const { document, here } = input;
  const still = useSettled(document, AHEAD_STILL_MS) === document;
  const rows = document?.panels?.rows.length ?? 0;
  const ahead = input.ahead && still && input.editable && rows > 0 && !steelChosen(document);
  return {
    ahead,
    wants: {
      source: here || input.ahead,
      card: cardShown || ahead,
      made: here || ahead || input.shown || input.counts,
    },
  };
}

/** The steels the step asks: made ahead, the card's picks together alone. */
export function useAheadOffers(
  ahead: boolean,
  offers: ReadonlyMap<SteelKey, StudioSteel> | null,
): ReadonlyMap<SteelKey, StudioSteel> | null {
  return useMemo(() => {
    if (!ahead) return offers;
    const picked = offers?.get(PICKED);
    return picked === undefined ? null : new Map([[PICKED, picked]]);
  }, [ahead, offers]);
}
