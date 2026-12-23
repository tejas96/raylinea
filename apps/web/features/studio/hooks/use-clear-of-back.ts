'use client';
import { addAfterEffect } from '@react-three/fiber';
import { type RefObject, useEffect, useLayoutEffect } from 'react';

/** What stands on the map in the Roof and the Objects steps: each control, and each label. */
const MARKS = [
  '.hg-roof-at > *',
  '.hg-studio-objects-layer > :not(.hg-studio-object-float)',
  '[data-object-mark] > *',
  '.hg-studio-object-sun',
].join(', ');
/** A mark this near the button steps aside too, in CSS pixels. */
const CLEAR_PX = 4;

/** A control as it is drawn, not its wider touch room: what stands clear of the button stays in sight. */
const drawnOf = (mark: HTMLElement): Element =>
  mark.matches('.hg-roof-hit') ? (mark.firstElementChild ?? mark) : mark;

function clearOfBack(studio: HTMLElement | null): void {
  const pill = studio?.querySelector('[data-back-pill]')?.getBoundingClientRect();
  for (const mark of studio?.querySelectorAll<HTMLElement>(MARKS) ?? []) {
    const at = pill === undefined ? null : drawnOf(mark).getBoundingClientRect();
    const under =
      at !== null &&
      pill !== undefined &&
      at.left < pill.right + CLEAR_PX &&
      at.right > pill.left - CLEAR_PX &&
      at.top < pill.bottom + CLEAR_PX &&
      at.bottom > pill.top - CLEAR_PX;
    if (under) mark.dataset.underBack = 'true';
    else delete mark.dataset.underBack;
  }
}

/**
 * *Back to Panels* stands on the map at the foot: a control or a label it would cover steps out
 * of sight until the map moves it clear. Read once the marks have their place: after each drawn frame, and
 * after each render, which may bring a new one.
 */
export function useClearOfBack(studio: RefObject<HTMLElement | null>, leadsBack: boolean): void {
  useLayoutEffect(() => {
    if (leadsBack) clearOfBack(studio.current);
  });
  useEffect(() => {
    if (!leadsBack) return;
    const stop = addAfterEffect(() => clearOfBack(studio.current));
    return () => {
      stop();
      clearOfBack(studio.current);
    };
  }, [studio, leadsBack]);
}
