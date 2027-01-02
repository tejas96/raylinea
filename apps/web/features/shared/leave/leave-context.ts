'use client';
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef } from 'react';

/** A part of a page with something that is not saved. */
export interface HeldPart {
  /** Saves it now, and answers whether that worked: the person then leaves without a question. */
  readonly save?: () => Promise<boolean>;
  /** The person leaves it behind. */
  readonly drop?: () => void;
}

export interface LeaveGuard {
  /** A part of the page has something that is not saved, or (`null`) has it no more. */
  readonly hold: (part: string, held: HeldPart | null) => void;
  /**
   * Does `act` now, or first asks whether what is not saved may be lost. `isSaved` for the moment after a
   * save, when the form still holds what it sent.
   */
  readonly leave: (act: () => void, isSaved?: boolean) => void;
  /** Whether anything is not saved now. */
  readonly isHeld: boolean;
}

export const LeaveContext = createContext<LeaveGuard | null>(null);

export function useLeave(): LeaveGuard {
  const guard = useContext(LeaveContext);
  if (guard === null) throw new Error('useLeave needs a LeaveProvider round the app');
  return guard;
}

const NOTHING: HeldPart = {};

/** While `isHeld`, no way out of the page goes without a question, or without `save` first. */
export function useHold(isHeld: boolean, part: HeldPart = NOTHING): void {
  const { hold } = useLeave();
  const name = useId();
  const now = useRef(part);
  useLayoutEffect(() => {
    now.current = part;
  });
  const canSave = part.save !== undefined;
  useEffect(() => {
    const save = async () => (await now.current.save?.()) ?? false;
    const held = { drop: () => now.current.drop?.(), ...(canSave ? { save } : {}) };
    hold(name, isHeld ? held : null);
    return () => hold(name, null);
  }, [hold, name, isHeld, canSave]);
}
