'use client';
import { useEffect, useState } from 'react';

/** A search asks soon; a save waits until the word is finished. */
const PAUSE_MS = { search: 250, save: 800 } as const;

/** What a person typed, once they stopped for a moment. */
export function useSettled(typed: string, before: keyof typeof PAUSE_MS = 'search'): string {
  const [settled, setSettled] = useState(typed);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(typed), PAUSE_MS[before]);
    return () => clearTimeout(timer);
  }, [typed, before]);
  return typed === '' ? '' : settled;
}
