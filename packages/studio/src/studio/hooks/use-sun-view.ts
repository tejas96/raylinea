'use client';
import type { ModelView } from '@raylinea/domain';
import { type RefObject, useEffect, useRef } from 'react';
import type { OwnView } from './use-own-view';

/**
 * The camera as the time strip opens and closes: opening flies it to the sun's view
 * (`open`); closing gives the person the view they had before — or, where they moved the sun's
 * view, that one — through `close`, which is handed `null` where no view was kept and the view is
 * posed afresh.
 */
export function useSunView(
  /** The view the camera is going to; `null` before there is a camera. */
  going: () => ModelView | null,
  ownView: OwnView,
  /** Nothing moves before the first view is posed. */
  posed: RefObject<object | null>,
  sunShown: boolean,
  open: () => void,
  close: (to: ModelView | null) => void,
): void {
  const was = useRef(false);
  /** The view before the strip opened, and the person's moves by then. */
  const kept = useRef<{ readonly before: ModelView; readonly moves: number } | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the sun's view opening or closing is what moves it
  useEffect(() => {
    const shown = was.current;
    was.current = sunShown;
    const now = going();
    if (posed.current === null || shown === sunShown || now === null) return;
    if (sunShown) {
      kept.current = { before: now, moves: ownView.count() };
      open();
      return;
    }
    const left = kept.current;
    kept.current = null;
    // Moved meanwhile, the sun's view is the person's own: it stays.
    const same = left !== null && left.moves === ownView.count();
    close(left === null ? null : same ? left.before : now);
  }, [sunShown]);
}
