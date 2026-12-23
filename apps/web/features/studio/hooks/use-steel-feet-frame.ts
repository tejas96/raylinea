'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useNotePlaceFrame } from './use-note-place-frame';
import type { SteelSplitFrame } from './use-steel-split-frame';

/** Where the legs with no free place look, while their note stands; `null`: none. */
export function steelFeetLook({ step, steel }: StudioScreen) {
  return step === 'structure' ? (steel.roofs.feet?.stuck?.look ?? null) : null;
}

/**
 * The note of legs with no free place at rest: the camera goes close to the thing
 * the first leg stands on only when, standing, the note names another place — never as it first comes,
 * so the opening view stays on the whole building (`useNotePlaceFrame`). A view of the person's own only
 * slides.
 */
export function useSteelFeetFrame(studio: StudioScreen): SteelSplitFrame | null {
  const look = steelFeetLook(studio);
  const place =
    look === null
      ? null
      : {
          key: `${look.box.west}:${look.box.east}:${look.box.south}:${look.box.north}`,
          kind: 'stuck',
          box: look.box,
          upM: look.upM,
        };
  return useNotePlaceFrame(studio.step === 'structure', place);
}
