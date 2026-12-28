import { useEffect, useRef } from 'react';

/** The key named K; on a keyboard of other letters (Cyrillic, Devanagari), the one in its place. */
function isK({ key, code }: KeyboardEvent): boolean {
  const letter = key.toLowerCase();
  return letter === 'k' || (code === 'KeyK' && !/^[a-z]$/.test(letter));
}

/** Ctrl or Cmd with K opens the search from anywhere, also while a field has the keyboard. */
export function useSearchKey(open: () => void): void {
  const act = useRef(open);
  useEffect(() => {
    act.current = open;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const plain = (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
      if (!plain || !isK(event)) return;
      // The browser's own: its address bar.
      event.preventDefault();
      act.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
