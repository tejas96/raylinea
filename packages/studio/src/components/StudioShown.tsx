'use client';
import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef } from 'react';

/**
 * A tool that holds the keyboard focus and goes, or turns off, hands the focus to `to` (the pencil):
 * read before it goes, as once it is out of the page or off the browser has already let go.
 */
export function useHandFocus(
  gone: boolean,
  box: RefObject<HTMLElement | null>,
  to: RefObject<HTMLElement | null> | undefined,
): void {
  // Whether the focus is in the tool, followed by the focus's own events, never read while
  // rendering. The focus a tool loses as it goes or turns off still counts as held, so it is
  // handed on once the change is laid out.
  const held = useRef(false);
  useEffect(() => {
    const at = box.current;
    if (at === null) return;
    const into = () => {
      held.current = true;
    };
    const out = (event: FocusEvent) => {
      // Focus taken by the tool going (gone, set inert, turned off) is not a move away.
      const from = event.target;
      if (from instanceof Element && (!from.isConnected || from.closest('[inert], :disabled'))) {
        return;
      }
      held.current = event.relatedTarget instanceof Node && at.contains(event.relatedTarget);
    };
    at.addEventListener('focusin', into);
    at.addEventListener('focusout', out);
    return () => {
      at.removeEventListener('focusin', into);
      at.removeEventListener('focusout', out);
    };
  }, [box]);
  useLayoutEffect(() => {
    if (!gone || !held.current) return;
    held.current = false;
    to?.current?.querySelector<HTMLElement>('button')?.focus();
  }, [gone, to]);
}

/**
 * A tool the job in hand may set aside (`focus.ts`): set aside, it takes no place in its column, no
 * tap and no keyboard focus; it rises back into its place when the job ends. The columns stand on
 * the foot, so a tool coming or going moves only the tools above it, never one under a finger.
 * A tool that goes, or turns off (`off`), while it holds the focus hands it to `focusTo` (the pencil).
 */
export function Shown({
  when,
  off = false,
  focusTo,
  children,
}: {
  when: boolean;
  off?: boolean;
  focusTo?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const box = useRef<HTMLSpanElement>(null);
  useHandFocus(!when || off, box, focusTo);
  return (
    <span ref={box} className="hg-studio-focus" data-hidden={!when} inert={!when}>
      {children}
    </span>
  );
}
