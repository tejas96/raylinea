'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useState } from 'react';
import type { SteelSplitFrame } from './use-steel-split-frame';
import { roofsFrameOf } from './use-steel-tap-frame';

interface Held extends SteelSplitFrame {
  readonly key: string;
}

/**
 * A kind of roof opened on the steel card, among several: the camera goes to its roofs, so the frame a
 * person tries there is the one they see. Back at the card's list the ask goes, and the house stands whole
 * again over the card.
 */
export function useSteelLineFrame(studio: StudioScreen): SteelSplitFrame | null {
  const card = studio.step === 'structure' ? studio.steel.card : null;
  const line = card !== null && card.lines.length > 1 ? card.open : null;
  const [held, setHeld] = useState<Held | null>(null);
  if (line === null) {
    if (held !== null) setHeld(null);
  } else if (held?.key !== line.key) {
    const roofs = roofsFrameOf(studio, line.on);
    if (roofs !== null) setHeld({ key: line.key, ask: {}, ...roofs });
  }
  return line === null ? null : held;
}
