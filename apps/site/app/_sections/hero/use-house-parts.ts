import { type RefObject, useCallback, useRef } from 'react';
import type { HouseParts } from './residential/house-page';

function present<T>({ current }: RefObject<T | null>, name: string): T {
  if (!current) throw new Error(`The page has no ${name}`);
  return current;
}

/** The parts of the page that the scene moves or writes itself, many times each second. */
export function useHouseParts() {
  const refs = useRef({
    hero: useRef<HTMLElement>(null),
    light: useRef<HTMLCanvasElement>(null),
    drawing: useRef<HTMLCanvasElement>(null),
    logo: useRef<HTMLSpanElement>(null),
    sun: useRef<HTMLButtonElement>(null),
    hint: useRef<HTMLSpanElement>(null),
    start: useRef<HTMLButtonElement>(null),
    clock: useRef<HTMLSpanElement>(null),
    power: useRef<HTMLSpanElement>(null),
    design: useRef<HTMLParagraphElement>(null),
    tree: useRef<HTMLSpanElement>(null),
    chimney: useRef<HTMLSpanElement>(null),
    loss: useRef<HTMLSpanElement>(null),
  }).current;

  const parts = useCallback((): HouseParts => {
    const logo = present(refs.logo, 'logo').querySelector('svg');
    if (!logo) throw new Error('The page has no logo');
    return {
      logo,
      hero: present(refs.hero, 'hero'),
      light: present(refs.light, 'light'),
      drawing: present(refs.drawing, 'drawing'),
      sun: present(refs.sun, 'sun'),
      hint: present(refs.hint, 'hint'),
      start: present(refs.start, 'start button'),
      clock: present(refs.clock, 'clock'),
      power: present(refs.power, 'power'),
      design: present(refs.design, 'design'),
      labels: {
        tree: present(refs.tree, 'tree label'),
        chimney: present(refs.chimney, 'chimney label'),
        loss: present(refs.loss, 'loss label'),
      },
    };
  }, [refs]);
  return { refs, parts };
}
