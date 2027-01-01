'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useState } from 'react';
import type { SteelSplitFrame } from './use-steel-split-frame';

interface Held extends SteelSplitFrame {
  readonly key: string;
  /** How it is built stands open; a closed one keeps its frame, so nothing older flies the view back. */
  readonly open: boolean;
  /** Asked again by a later step of the same view. */
  readonly again: boolean;
}

/**
 * How it is built frames every table whole, the card under it: as the view opens and
 * at each step (`again`), where a view the person moved keeps its zoom; a step on the same rows asks the
 * same frame, which moves nothing. The frame stays after × (it goes with the step);
 * opening the view again frames the rows again.
 */
export function useSteelBuildFrame(studio: StudioScreen): Held | null {
  const here = studio.step === 'structure';
  const near = here ? (studio.steel.views.drawn?.build?.near ?? null) : null;
  const at = here ? (studio.steel.views.build?.at ?? null) : null;
  const [held, setHeld] = useState<Held | null>(null);
  if (near !== null) {
    const { box, upM } = near;
    const key = `${at}|${box.west}:${box.east}:${box.south}:${box.north}:${upM}`;
    if (held === null || held.key !== key || !held.open)
      setHeld({ key, open: true, again: held?.open === true, ask: {}, box, upM });
  } else if (!here && held !== null) {
    setHeld(null);
  } else if (held?.open === true) {
    setHeld({ ...held, open: false });
  }
  return held;
}
