'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useState } from 'react';
import type { SteelSplitFrame } from './use-steel-split-frame';

interface Held extends SteelSplitFrame {
  readonly key: string;
  readonly open: boolean;
}

/** The ground framed round a rod: at least this far each way, and as far as the rod stands tall. */
const REACH_M = 3;

/** The lightning rod open at the foot, by its id; `null`: none. */
export const steelRodOpen = ({ step, steel }: StudioScreen): string | null =>
  step === 'structure' && steel.foot?.kind === 'rod' ? steel.foot.id : null;

/**
 * A lightning rod picked is seen close: the camera goes to it, its foot and its
 * whole mast in view, each time it opens and for another rod. The frame stays after it closes, so an
 * older frame never flies the view back; it goes with the step. A view of the person's own only slides.
 */
export function useSteelRodFrame(studio: StudioScreen): SteelSplitFrame | null {
  const here = studio.step === 'structure';
  const id = steelRodOpen(studio);
  const [held, setHeld] = useState<Held | null>(null);
  if (id !== null && (held?.key !== id || !held.open)) {
    const rod = studio.document?.panels?.safety.rods.find((one) => one.id === id);
    const roof = studio.document?.roofs.findIndex((one) => one.id === rod?.on) ?? -1;
    if (rod !== undefined) {
      const r = Math.max(REACH_M, rod.height.metres);
      const { east, north } = rod.at;
      const box = { west: east - r, east: east + r, south: north - r, north: north + r };
      // Looked at half its height: its foot and its top both in view.
      const upM = (studio.scene.levels[roof]?.topM ?? 0) + rod.height.metres / 2;
      setHeld({ key: id, open: true, ask: {}, box, upM });
    }
  } else if (id === null && held?.open === true) {
    setHeld({ ...held, open: false });
  } else if (!here && held !== null) {
    setHeld(null);
  }
  return held;
}
