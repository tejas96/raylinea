'use client';
import {
  type RoofFacts,
  type StudioDocument,
  steelNotesToLook,
  steelToLook,
} from '@raylinea/domain';
import { useEffect, useMemo, useState } from 'react';
import type { SteelFigures } from './steel-shown';
import { steelChosen } from './use-steel-made';

/** What the maker makes a design's steel from. */
const madeFrom = ({ steel, panels, roofs, objects }: StudioDocument) =>
  [steel, panels, roofs, objects] as const;

/** The maker's last count of what waits, and the design it was of. */
interface LastSaid {
  readonly of: ReturnType<typeof madeFrom>;
  readonly count: number;
}

/**
 * How many things of the Structure step wait for a look: no steel chosen after ×, or steel that could not
 * be made, and each note of the steel to put right. While the maker is not asked, in another step, what it
 * last said stands as long as its design does; past that the design alone says what is left. `inNotes`:
 * how many of them the list of notes names.
 */
export function useSteelToCheck(input: {
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly own: SteelFigures | null;
  /** The maker failed on the design's own steel, or on the card's. */
  readonly failed: boolean;
  /** × on the first card. */
  readonly declined: boolean;
}): { readonly count: number; readonly inNotes: number } {
  const { document, facts, own, failed, declined } = input;
  const [last, setLast] = useState<LastSaid | null>(null);
  useEffect(() => {
    if (own !== null && document !== null)
      setLast({ of: madeFrom(document), count: steelNotesToLook(own.notes) });
  }, [own, document]);
  const toLook = useMemo(() => {
    if (own !== null) return steelNotesToLook(own.notes);
    if (document === null) return 0;
    const now = madeFrom(document);
    if (last?.of.every((part, i) => part === now[i])) return last.count;
    return steelToLook(document, facts);
  }, [own, document, facts, last]);
  const hasPanels = (document?.panels?.rows.length ?? 0) > 0;
  const waits = (hasPanels && !steelChosen(document) && declined) || failed;
  return { count: (waits ? 1 : 0) + toLook, inNotes: toLook };
}
