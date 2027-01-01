import { useLayoutEffect } from 'react';
import { useOwnWidth } from '../../primitives/use-own-width';
import { cn } from '../../shadcn/cn';
import { KNOB_HALF_PX } from '../../shadcn/slider';
import type { SliderTick } from './Slider.types';
import { type TickOnTrack, wordsApart } from './slider-math';

/** Two ticks' words keep this far apart, in CSS pixels. */
const WORDS_GAP_PX = 8;

/**
 * Each named tick's word under the track, under its tick. Two ticks close together would lay their
 * words on each other: once laid out, and again as the row resizes, the words are measured and moved
 * apart by the least, inside the row (`wordsApart`). Before that, and with no script, each stands
 * centred under its tick.
 */
export function SliderTicks({
  named,
  beside,
}: {
  named: readonly TickOnTrack<SliderTick>[];
  /** − and + stand beside the track, so its column is the middle one. */
  beside: boolean;
}) {
  const [row, width] = useOwnWidth();
  const placesKey = named.map(({ tick, percent }) => `${percent}:${tick.label ?? ''}`).join('|');
  // biome-ignore lint/correctness/useExhaustiveDependencies: new words, new places or a new width lay them again
  useLayoutEffect(() => {
    const box = row.current;
    if (box === null) return;
    const words = [...box.children].filter((node) => node instanceof HTMLElement);
    // The row is as long as the knob's way; a word may run past it as far as the rail does.
    const starts = wordsApart(
      named.map(({ percent }) => KNOB_HALF_PX + (percent / 100) * box.clientWidth),
      words.map((word) => word.offsetWidth),
      box.clientWidth + 2 * KNOB_HALF_PX,
      WORDS_GAP_PX,
    );
    words.forEach((word, i) => {
      word.style.insetInlineStart = `${(starts[i] ?? 0) - KNOB_HALF_PX}px`;
      word.style.translate = 'none';
    });
  }, [placesKey, width]);
  return (
    <div
      ref={row}
      data-slot="slider-ticks"
      aria-hidden="true"
      className={cn('relative row-start-2 mx-2.5 mt-1 h-4', beside && 'col-start-2')}
    >
      {named.map(({ tick, percent }) => (
        <span
          key={tick.value}
          data-slot="slider-tick-word"
          className="absolute top-0 -translate-x-1/2 rtl:translate-x-1/2 text-xs whitespace-nowrap text-muted-foreground tabular-nums"
          style={{ insetInlineStart: `${percent}%` }}
        >
          {tick.label}
        </span>
      ))}
    </div>
  );
}
