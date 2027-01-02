'use client';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';

/** Asks before a move away; calls `leave` only once the person chose to go, or `stay` where they chose not to. */
type Ask = (leave: () => void, stay?: () => void) => void;

/** What a page has that is not stored yet. */
export interface LeaveHold {
  readonly ask: Ask;
  /** It is lost where the person moves to another page of this app. */
  readonly held: boolean;
  /** A save runs: it ends by itself in a moment, and is lost only where this app itself is closed. */
  readonly saves: boolean;
}

interface LeaveGuardHolder {
  current: LeaveHold | null;
}

const LeaveGuardContext = createContext<LeaveGuardHolder | null>(null);

/**
 * The one place a page with an unsaved change is asked about before an in-app move: the shell's
 * rail, its search and the settings side list go through `useGuardedMove`.
 * Mounted once by the shell around every inside page.
 */
export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  const holder = useRef<LeaveHold | null>(null);
  return <LeaveGuardContext.Provider value={holder}>{children}</LeaveGuardContext.Provider>;
}

/**
 * A move that asks first while a page holds a change: `move` runs at once when nothing is held.
 * Outside the shell (no provider) it moves at once.
 */
export function useGuardedMove(): (move: () => void) => void {
  const holder = useContext(LeaveGuardContext);
  return (move) => {
    const hold = holder?.current ?? null;
    if (hold?.held) hold.ask(move);
    else move();
  };
}

/** What the page holds at this moment — for who closes this app itself, as the product around it. */
export function useLeaveHold(): () => LeaveHold | null {
  const holder = useContext(LeaveGuardContext);
  return useCallback(() => holder?.current ?? null, [holder]);
}

/**
 * A page holding a change: while `held`, an in-app move asks through `ask`, and closing or reloading
 * the tab gets the browser's own prompt. The browser's Back leaves without asking — Next's router
 * gives no safe hold on it (owner ruling D1 A).
 *
 * `saves`: a save runs, held or not. An in-app move lets it end; who closes the app waits for it first.
 */
export function useLeaveGuard(held: boolean, ask: Ask, saves = false): void {
  const holder = useContext(LeaveGuardContext);
  const latest = useRef(ask);
  useLayoutEffect(() => {
    latest.current = ask;
  });
  useEffect(() => {
    if (!(held || saves) || holder === null) return;
    const drop = () => {
      if (holder.current === hold) holder.current = null;
    };
    const hold: LeaveHold = {
      held,
      saves,
      // Who chose to go is not asked a second time on the way out.
      ask: (leave, stay) =>
        latest.current(() => {
          drop();
          leave();
        }, stay),
    };
    holder.current = hold;
    if (!held) return drop;
    const prompt = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', prompt);
    return () => {
      drop();
      window.removeEventListener('beforeunload', prompt);
    };
  }, [held, holder, saves]);
}
