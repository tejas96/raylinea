'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * The way out of a page that holds a change, asked first.
 * The platform holds the move and hands it here — the web's in-app moves
 * (`useLeaveGuard`), the phone's way back and system Back (`usePreventRemove`) — and the move runs
 * only once the person chose to leave.
 */
export interface LeaveAsk {
  readonly asking: boolean;
  /** A move away was held: the ask opens, and the move waits for the answer. `onStay` runs where they stay. */
  ask(move: () => void, onStay?: () => void): void;
  stay(): void;
  /** Drops the change, then makes the held move. */
  leave(): void;
}

/** `discard` drops the page's change; it runs only on *Leave*, before the held move. */
export function useLeaveAsk(discard: () => void): LeaveAsk {
  const [held, setHeld] = useState<(() => void) | null>(null);
  /* Who asked from outside the page waits for an answer: the page that goes, or is asked again, gives it too. */
  const stayed = useRef<(() => void) | undefined>(undefined);
  const stay = useCallback(() => {
    const tell = stayed.current;
    stayed.current = undefined;
    tell?.();
  }, []);
  useEffect(() => stay, [stay]);
  return {
    asking: held !== null,
    ask: (move, onStay) => {
      stay();
      stayed.current = onStay;
      setHeld(() => move);
    },
    stay: () => {
      setHeld(null);
      stay();
    },
    leave: () => {
      if (held === null) return;
      stayed.current = undefined;
      setHeld(null);
      discard();
      held();
    },
  };
}
