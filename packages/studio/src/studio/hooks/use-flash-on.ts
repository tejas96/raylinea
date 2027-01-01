'use client';
import type { SteelScreen } from '@raylinea/data/react';
import { useEffect, useState } from 'react';

/** How long the numbers of rows whose steel changed by itself flash, once. */
const FLASH_MS = 1400;
const NONE: ReadonlySet<number> = new Set();

/**
 * The tables whose numbers flash now: those of the newest flash, for one flash's time;
 * then none, so marks laid again as the view moves do not flash twice. With less motion the page's
 * stylesheet draws no flash at all.
 */
export function useFlashOn(flash: SteelScreen['flash']): ReadonlySet<number> {
  const [on, setOn] = useState<number | null>(null);
  const id = flash?.id ?? null;
  useEffect(() => {
    if (id === null) return;
    setOn(id);
    const done = window.setTimeout(() => setOn(null), FLASH_MS);
    return () => window.clearTimeout(done);
  }, [id]);
  return flash !== null && on === flash.id ? flash.tables : NONE;
}
