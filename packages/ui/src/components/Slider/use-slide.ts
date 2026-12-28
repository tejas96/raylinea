import { useEffect, useInsertionEffect, useRef, useState } from 'react';
import type { SliderProps } from './Slider.types';

/**
 * One slide, as `Slider.types.ts` says it: the value shown while a finger, the
 * mouse or a key holds it, else the value given — a caller that saves only on `onCommit` gives no
 * new value while it is held, so the knob would spring back under the finger — and how it ends.
 *
 * `live` asks the caller only for a value other than the last one held (a finger that rests still
 * moves by a pixel, and a caller that answers one value with its neighbour would be asked again
 * and swing), and never for the given value before anything moved. `keep` ends the slide where it
 * holds: committed only when it moved. `drop` ends a slide the system took back: nothing is saved,
 * and a caller that was asked is handed the value the slide began from. A slider taken away while a
 * slide is open (a sheet that closes, a switch to typing) drops it, so `onEnd` still comes once.
 */
export function useSlide({
  value,
  onInput,
  onCommit,
  onEnd,
}: Pick<SliderProps, 'onInput' | 'onCommit' | 'onEnd'> & { readonly value: number }) {
  const [held, setHeld] = useState<number | null>(null);
  // The last value held and the value the slide began from; `null` while nothing moved it.
  const slide = useRef<{ last: number; readonly from: number } | null>(null);
  const settle = () => {
    slide.current = null;
    setHeld(null);
  };
  const latest = useRef({ onInput, onEnd });
  useInsertionEffect(() => {
    latest.current = { onInput, onEnd };
  });
  useEffect(
    () => () => {
      const now = slide.current;
      if (now === null) return;
      slide.current = null;
      latest.current.onInput?.(now.from);
      latest.current.onEnd?.();
    },
    [],
  );
  return {
    /** What a finger, the mouse or a key holds now; `null` between slides. */
    held,
    shown: held ?? value,
    live: (next: number) => {
      const now = slide.current;
      if (now === null ? next === value : now.last === next) return;
      if (now === null) slide.current = { last: next, from: value };
      else now.last = next;
      setHeld(next);
      onInput?.(next);
    },
    keep: () => {
      const now = slide.current;
      if (now === null) return;
      settle();
      onCommit?.(now.last);
      onEnd?.();
    },
    drop: () => {
      const now = slide.current;
      if (now === null) return;
      settle();
      onInput?.(now.from);
      onEnd?.();
    },
  };
}
