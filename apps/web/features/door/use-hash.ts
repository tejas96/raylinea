'use client';
import { useEffect, useState } from 'react';

/**
 * What stands behind the `#` of the address: the browser tells no server of it, so the secret of a link
 * stands only there. `null` until the browser was asked.
 */
export function useHash(): string | null {
  const [hash, setHash] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setHash(location.hash.slice(1));
    read();
    // Another link, pasted over this one, does not load the page again.
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return hash;
}
