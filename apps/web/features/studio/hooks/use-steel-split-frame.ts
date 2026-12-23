'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useState } from 'react';
import type { GroundBox } from '../components/camera-poses';

/**
 * A frame the Structure step asks for itself: its ask, the ground it frames, and the height the camera
 * looks at.
 */
export interface SteelSplitFrame {
  readonly ask: object;
  readonly box: GroundBox;
  readonly upM: number;
}

interface Held extends SteelSplitFrame {
  readonly key: string;
}

/**
 * A slab joint's split ask goes close to the joint on the row it names, its legs
 * each side and the joint's name in view: each row it asks about is framed once, as its ask comes. The
 * ask stands after the last row is answered, so an older frame never takes over and flies the view
 * back; it goes with the step.
 */
export function useSteelSplitFrame(studio: StudioScreen): SteelSplitFrame | null {
  const here = studio.step === 'structure';
  const split = here ? studio.steel.hand.split : null;
  const [held, setHeld] = useState<Held | null>(null);
  if (split !== null && held?.key !== split.key) {
    const roof = studio.document?.roofs.findIndex((one) => one.id === split.roof) ?? -1;
    const upM = studio.scene.levels[roof]?.topM ?? 0;
    setHeld({ key: split.key, ask: {}, box: split.box, upM });
  } else if (!here && held !== null) {
    setHeld(null);
  }
  return held;
}
