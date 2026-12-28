import type { DrawerRootChangeEventDetails } from '@base-ui/react/drawer';
import { usePresence } from 'motion/react';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

/** What closes each open layer, the last on top. */
const layers: RefObject<() => void>[] = [];

/**
 * How a dialog or a side panel opens and closes. The holder's `open` is the one truth: Escape, a
 * press outside or a swipe only reports `onClose`, so a holder that asks first keeps the part open.
 * A part its holder mounts only while it is open goes with its own motion under `AnimatePresence`.
 *
 * Android's Back reaches the panel under an ask or a notice, which stands beside it and not inside
 * it. So whichever layer is told, the top one answers.
 */
export function useOverlay(open: boolean, onClose: () => void) {
  const close = useRef(onClose);
  useLayoutEffect(() => {
    close.current = onClose;
  });
  const [here, gone] = usePresence();
  // Base UI moves a part in only when it goes from closed to open, and one may mount open.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const asked = open && ready;
  const shown = asked && here;
  useEffect(() => {
    if (!shown) return;
    layers.push(close);
    return () => {
      layers.splice(layers.indexOf(close), 1);
    };
  }, [shown]);
  // One that stood closed as its holder left has no motion to wait for.
  useEffect(() => {
    if (!here && !asked) gone();
  }, [here, asked, gone]);
  return {
    open: shown,
    onOpenChange: (next: boolean, change: DrawerRootChangeEventDetails) => {
      if (next) return;
      // The part stays as its holder set it.
      change.cancel();
      // Else Android sends the same Escape again, as a Back (`CloseWatcher`).
      if (change.reason === 'escape-key') change.event.preventDefault();
      layers.at(-1)?.current();
    },
    onOpenChangeComplete: (next: boolean) => {
      if (!next && !here) gone();
    },
  };
}
