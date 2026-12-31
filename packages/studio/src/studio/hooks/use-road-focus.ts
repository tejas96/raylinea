'use client';
import type { RoadView } from '@raylinea/domain';
import { type RefObject, useEffect } from 'react';

/** The box's big press, or the big view's Line up: the act a person takes next there. */
const NEXT_ACT = '.hg-road-acts button, .hg-road-top-act button';

/**
 * The road view's controls take each other's place: the box's big press goes when the photo is big,
 * the big view's × goes when it steps back beside the design, Try again goes when the search starts
 * again, the line-up sheet goes on Done, and a phone's tool goes when the box takes the foot. A
 * press that removes its own control leaves the focus on nothing: it goes to where the person goes
 * next — the box's big press, Line up in the big view, or that head's × where there is neither. A
 * focus that moved elsewhere by itself stays there.
 */
export function useRoadFocus(
  view: RoadView,
  top: RefObject<HTMLElement | null>,
  head: RefObject<HTMLElement | null>,
): void {
  const { open, lining } = view;
  const search = view.photos.kind;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new search is a new card in the box, and the sheet closed is the head back, as a new view is a new head
  useEffect(() => {
    if (open === 'closed' || lining) return;
    const frame = requestAnimationFrame(() => {
      const at = document.activeElement;
      if (at !== null && at !== document.body) return;
      // The next act comes first; where there is none (a reader, a search still out), the head's ×.
      const holder = open === 'big' ? top.current : head.current;
      const first = holder?.querySelector<HTMLElement>('button') ?? null;
      const next = holder?.querySelector<HTMLElement>(NEXT_ACT) ?? null;
      (next ?? first)?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, search, lining, top, head]);
}
