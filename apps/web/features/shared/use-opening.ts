'use client';
import { useState } from 'react';

/**
 * Lets a panel begin anew each time it opens, however it went away: by its own button, with the page, or as
 * another panel took its place. `begin` sets the panel's own state and nothing else.
 */
export function useOpening(open: boolean, begin: () => void): void {
  const [was, setWas] = useState(open);
  if (was === open) return;
  setWas(open);
  if (open) begin();
}
