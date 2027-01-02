'use client';
import { createContext, use, useEffect } from 'react';

/** Takes the name of the one record that a part has open, for the way back at the top of the page. */
export const OpenedContext = createContext<(name: string | null) => void>(() => undefined);

/** The page is called after this record while its part has it open. */
export function useOpened(name: string): void {
  const say = use(OpenedContext);
  useEffect(() => {
    say(name);
    return () => say(null);
  }, [say, name]);
}
