import { useCallback, useLayoutEffect, useRef } from 'react';

const OPEN_LAYER = '[role$="dialog"]:not([data-closed])';

/**
 * Where the focus goes as a dialog or a panel closes: to what opened it (`finalFocus` of Base UI). Base
 * UI looks for it after the fields inside have asked for the keyboard, and then finds an older one. A layer
 * that opened as this one left has the focus already, and keeps it.
 */
export function useOpener(open: boolean): () => HTMLElement | boolean {
  const opener = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement;
  }, [open]);
  return useCallback(() => {
    if (document.activeElement?.closest(OPEN_LAYER) != null) return false;
    const { current } = opener;
    // A letter key opened it: without this, the first link of the page would be next.
    if (current === document.body) return document.querySelector('main') ?? true;
    return current instanceof HTMLElement && current.isConnected ? current : true;
  }, []);
}
