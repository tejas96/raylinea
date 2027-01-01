'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useState } from 'react';
import { reachOf, steelRowListed } from './use-steel-part-reveal';
import type { SteelSplitFrame } from './use-steel-split-frame';

interface Held {
  /** The table open now; `null` once its sheet closed. */
  readonly table: number | null;
  readonly frame: SteelSplitFrame | null;
}

/**
 * A row opened from All steel: the list names it by its number alone, so the camera
 * goes to it, its whole table in the room beside its sheet and its legs lit in the studio blue — each
 * time a row opens. The frame stays after the sheet closes, so an older frame never flies the view
 * back; it goes with the step.
 */
export function useSteelRowFrame(studio: StudioScreen): SteelSplitFrame | null {
  const here = studio.step === 'structure';
  const table = steelRowListed(studio);
  const near = studio.steel.hand.inHand.near;
  const made = studio.steelDrawn.made;
  const reach = table === null || near === null || made === null ? null : reachOf(near, made);
  const [held, setHeld] = useState<Held | null>(null);
  if (table !== null && reach !== null && held?.table !== table) {
    setHeld({ table, frame: { ask: {}, ...reach } });
  } else if (table === null && held !== null && held.table !== null) {
    setHeld({ table: null, frame: held.frame });
  } else if (!here && held !== null) {
    setHeld(null);
  }
  return held?.frame ?? null;
}
