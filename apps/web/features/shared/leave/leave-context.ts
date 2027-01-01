'use client';
import { createContext, useContext, useEffect, useId } from 'react';

export interface LeaveGuard {
  /** A part of the page has something that is not saved, or has it no more. */
  readonly hold: (part: string, isHeld: boolean) => void;
  /** Does `act` now, or first asks whether what is not saved may be lost. */
  readonly leave: (act: () => void) => void;
}

export const LeaveContext = createContext<LeaveGuard | null>(null);

export function useLeave(): LeaveGuard {
  const guard = useContext(LeaveContext);
  if (guard === null) throw new Error('useLeave needs a LeaveProvider round the app');
  return guard;
}

/** While `isHeld`, no way out of the page goes without a question. */
export function useHold(isHeld: boolean): void {
  const { hold } = useLeave();
  const part = useId();
  useEffect(() => {
    hold(part, isHeld);
    return () => hold(part, false);
  }, [hold, part, isHeld]);
}
