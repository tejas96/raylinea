import { useEffect, useLayoutEffect, useRef } from 'react';

const TYPED = 'input:not([type="hidden"], [type="radio"], [type="checkbox"]), textarea';
const firstFieldIn = (row: HTMLElement | null) =>
  row?.querySelector<HTMLElement>(`${TYPED}, [role="combobox"]`) ??
  row?.querySelector<HTMLElement>('input, button');

/** A list or a calendar that the field opened is drawn on the page's root, and belongs to it. */
const isOfField = (row: HTMLElement | null, target: EventTarget | null) =>
  target instanceof Element &&
  (row?.contains(target) === true || target.closest('.rl-float, dialog') !== null);

interface FieldInPlace {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

/**
 * The keyboard goes into the field as it opens and back to the words as it closes. A press elsewhere,
 * Escape, or Enter in a line of text closes it.
 */
export function useFieldInPlace({ isOpen, onClose }: FieldInPlace) {
  const row = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const close = useRef(onClose);
  const wasOpen = useRef(false);
  const goesBack = useRef(false);
  useLayoutEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!isOpen) {
      if (wasOpen.current && goesBack.current) opener.current?.focus();
      wasOpen.current = false;
      goesBack.current = false;
      return;
    }
    wasOpen.current = true;
    if (row.current?.contains(document.activeElement) !== true) firstFieldIn(row.current)?.focus();
    const onPress = (event: PointerEvent) => {
      if (!isOfField(row.current, event.target)) close.current();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !isOfField(row.current, event.target)) return;
      const isLine = event.target instanceof HTMLInputElement;
      const isListOpen = (event.target as Element).getAttribute('aria-expanded') === 'true';
      if (isListOpen || (event.key !== 'Escape' && !(event.key === 'Enter' && isLine))) return;
      event.preventDefault();
      goesBack.current = true;
      close.current();
    };
    document.addEventListener('pointerdown', onPress, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPress, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);
  return { row, opener };
}
