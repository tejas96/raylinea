'use client';
import type { History, StudioDocument } from '@raylinea/domain';
import { useEffect, useInsertionEffect, useRef } from 'react';

/**
 * Calls `onWalk` when an Undo or a Redo walked the design: the design shown now is the
 * one before the last, or the one after. What a part held of the design it was made on — legs being
 * placed, a run of taps — may name what is gone, so it lets go.
 */
export function useDesignWalked(
  history: { readonly current: History<StudioDocument> | null },
  document: StudioDocument | null,
  onWalk: () => void,
) {
  const seen = useRef(history.current);
  const walk = useRef(onWalk);
  useInsertionEffect(() => {
    walk.current = onWalk;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: each design shown is compared with the last
  useEffect(() => {
    const now = history.current;
    const was = seen.current;
    seen.current = now;
    if (now === null || was === null || now === was) return;
    if (now.present === was.past.at(-1) || now.present === was.future[0]) walk.current();
  }, [document]);
}
