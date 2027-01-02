'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { LeaveAct } from './leave-context';

const MARK = 'raylineaHeld';

/** Back over the page's own step and the page. */
const OVER_BOTH = -2;

const isMarked = () =>
  typeof history.state === 'object' && history.state !== null && MARK in history.state;

const stepHere = () => (isMarked() ? location.href : null);

/** One more step at the same address. Back takes this one away first, and the page can ask. */
function addStep() {
  if (!isMarked()) history.pushState({ ...history.state, [MARK]: true }, '', location.href);
}

/**
 * Back is a way out that no code can stop, so a page with something unsaved puts one step of its own on
 * top. When all is saved, Back goes over that step by itself.
 */
export function useBackGuard(isHeld: boolean, leave: (act: LeaveAct) => void): void {
  const pathname = usePathname();
  /** The address of the own step, while the page stands on one. */
  const ownStep = useRef<string | null>(null);
  const now = useRef({ isHeld, leave });
  useLayoutEffect(() => {
    now.current = { isHeld, leave };
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: each page has its own steps
  useEffect(() => {
    if (isHeld) addStep();
    ownStep.current = stepHere();
  }, [isHeld, pathname]);
  useEffect(() => {
    const onMove = () => {
      const isOverOwnStep = ownStep.current === location.href && !isMarked();
      ownStep.current = stepHere();
      if (!isOverOwnStep) return;
      if (!now.current.isHeld) {
        history.back();
        return;
      }
      addStep();
      ownStep.current = stepHere();
      now.current.leave(() => history.go(OVER_BOTH));
    };
    window.addEventListener('popstate', onMove);
    return () => window.removeEventListener('popstate', onMove);
  }, []);
}
