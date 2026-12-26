import type { PanelCardView } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { type SliderTick, useFormat } from '@raylinea/ui';

/** Where two words would meet, the one a person looks for first keeps its place. */
const WORD_ORDER = ['bill', 'raise', 'load', 'incentive'] as const;
/** The slider's − and + beside its track, with their gaps, in CSS pixels. */
const STEPPERS_PX = 66;
/** The least room between two words, and how wide a letter of the caption's size stands. */
const GAP_PX = 7;
const LETTER_PX = { narrow: 3, wide: 11, other: 7 };
const NARROW = /[ iljI.,]/;
const WIDE = /[WMmw]/;

const widthOf = (word: string): number =>
  [...word].reduce(
    (sum, letter) =>
      sum +
      (NARROW.test(letter)
        ? LETTER_PX.narrow
        : WIDE.test(letter)
          ? LETTER_PX.wide
          : LETTER_PX.other),
    0,
  );

/**
 * The points under *How many* a person cares about: the bill, the load, what the
 * power company raises by itself, the incentive's size. A point stands with its word or not at all:
 * a bare mark says nothing. `widthPx`: the slider's own room; `null` until it is measured.
 */
export function useSliderWords(
  card: PanelCardView,
  words: StudioCanvasWords['panel'],
  widthPx: number | null,
): readonly SliderTick[] {
  const format = useFormat();
  if (widthPx === null) return [];
  const perPanel = (widthPx - STEPPERS_PX) / Math.max(card.fits - 1, 1);
  const stands: { readonly x: number; readonly half: number }[] = [];
  const shown: SliderTick[] = [];
  for (const what of WORD_ORDER) {
    const tick = card.ticks.find((one) => one.what === what);
    if (tick === undefined) continue;
    const label = words.tick(what, tick.kw === null ? '' : format.number(tick.kw));
    const x = (tick.count - 1) * perPanel;
    const half = widthOf(label) / 2;
    if (stands.some((other) => Math.abs(other.x - x) < other.half + half + GAP_PX)) continue;
    stands.push({ x, half });
    shown.push({ value: tick.count, label });
  }
  return shown.sort((a, b) => a.value - b.value);
}
