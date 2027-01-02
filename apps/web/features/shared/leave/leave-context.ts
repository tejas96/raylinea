'use client';
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef } from 'react';

/** A part of a page with something that is not saved. */
export interface HeldPart {
  /** Saves it now, and answers whether that worked: the person then leaves without a question. */
  readonly save?: () => Promise<boolean>;
  /** The person leaves it behind. */
  readonly drop?: () => void;
  /** It stays on the device for its company, so a way out need not ask. */
  readonly isKept?: boolean;
}

/** A way out. One that can fail answers whether it worked: what is typed is given up only then. */
export type LeaveAct = (() => void) | (() => Promise<boolean>);

export interface LeaveGuard {
  /** A part of the page has something that is not saved, or (`null`) has it no more. */
  readonly hold: (part: string, held: HeldPart | null) => void;
  /**
   * Does `act` now, or first asks whether what is not saved may be lost. `isSaved` for the moment after a
   * save, when the form still holds what it sent.
   */
  readonly leave: (act: LeaveAct, isSaved?: boolean) => void;
  /** Whether a way out would lose something now. */
  readonly isHeld: boolean;
  /** Whether anything typed is on the page, kept or not: then it must not become another company's page. */
  readonly isTyped: boolean;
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
  const isKept = part.isKept === true;
  useEffect(() => {
    const save = async () => (await now.current.save?.()) ?? false;
    const held = { isKept, drop: () => now.current.drop?.(), ...(canSave ? { save } : {}) };
    hold(name, isHeld ? held : null);
    return () => hold(name, null);
  }, [hold, name, isHeld, canSave, isKept]);
}
