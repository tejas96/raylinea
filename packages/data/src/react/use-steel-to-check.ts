'use client';
import {
  type RoofFacts,
  type StudioDocument,
  steelNotesToLook,
  steelToLook,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { SteelFigures } from './steel-shown';
import { steelChosen } from './use-steel-made';

/**
 * How many things of the Structure step wait for a look: no steel chosen after ×, or steel that could not
 * be made, and each note of the steel to put right. While the maker is not asked, in another step, the
 * design alone says what is left.
 */
export function useSteelToCheck(input: {
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly own: SteelFigures | null;
  /** The maker failed on the design's own steel, or on the card's. */
  readonly failed: boolean;
  /** × on the first card. */
  readonly declined: boolean;
}): number {
  const { document, facts, own, failed, declined } = input;
  const toLook = useMemo(() => {
    if (own !== null) return steelNotesToLook(own.notes);
    return document === null ? 0 : steelToLook(document, facts);
  }, [own, document, facts]);
  const hasPanels = (document?.panels?.rows.length ?? 0) > 0;
  const waits = (hasPanels && !steelChosen(document) && declined) || failed;
  return (waits ? 1 : 0) + toLook;
}
