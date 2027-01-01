'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FrameKept } from '../components/camera-reveal';

/**
 * A card's frame, and the ask to give the camera back once the card is left (`FrameKept`): the map is
 * left as it was before the card framed itself. `stays`: the camera stays where it is as the card goes
 * (a roof placed, another step taken, the person's own move meanwhile).
 */
export function useCardKept(card: object | null, stays: boolean): FrameKept {
  const open = useRef<object | null>(null);
  const [back, setBack] = useState<FrameKept['back']>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the card opening or closing is what asks
  useEffect(() => {
    if (card !== null) {
      open.current = card;
      return;
    }
    const from = open.current;
    open.current = null;
    if (from !== null && !stays) setBack({ from });
  }, [card]);
  return useMemo(() => ({ keep: card, back }), [card, back]);
}
