import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * Where the focus goes as a dialog or a panel closes: to what opened it (`finalFocus` of Base UI). Base
 * UI looks for it after the fields inside have asked for the keyboard, and then finds an older one.
 */
export function useOpener(open: boolean): () => HTMLElement | true {
  const opener = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement;
  }, [open]);
  return useCallback(() => {
    const { current } = opener;
    return current instanceof HTMLElement && current.isConnected ? current : true;
  }, []);
}
