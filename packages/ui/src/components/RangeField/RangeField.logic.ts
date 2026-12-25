import type { TranslatedText } from '@raylinea/contracts';
import { readFigure } from '@raylinea/domain';
import type { RangeFieldProps, RangeValue } from './RangeField.types';

/** Snap to the step and keep the step's own decimal precision — 0.05 must not print 0.30000000004. */
export function roundToStep(value: number, step: number): number {
  const decimals = (String(step).split('.')[1] ?? '').length;
  return Number((Math.round(value / step) * step).toFixed(decimals));
}

/** True when a pair still covers its whole span — an untouched dimension, which nothing counts. */
export function rangeIsAny(
  value: RangeValue | null | undefined,
  min: number,
  max: number,
): boolean {
  if (value === null || value === undefined) return true;
  return value[0] <= min && value[1] >= max;
}

/** `null` means the whole span, which is what an untouched filter dimension is. */
export function resolveRange(
  value: RangeValue | null | undefined,
  min: number,
  max: number,
): RangeValue {
  return value === null || value === undefined ? [min, max] : value;
}

/** The pair, ordered — the value is always low-then-high whichever handle produced it. */
export function orderPair(next: RangeValue): RangeValue {
  return [Math.min(next[0], next[1]), Math.max(next[0], next[1])];
}

/** The track a pair lies on. */
interface Track {
  readonly min: number;
  readonly max: number;
}

/** Where an end's thumb stands: on the track, on a step. A typed end may lie past the track or between two steps. */
export const thumbAt = (end: number, { min, max }: Track, step: number): number =>
  roundToStep(Math.min(max, Math.max(min, end)), step);

/** Of two thumbs on one spot, the one with more way to go: the other may stand against the end of the rail. */
export const freerEnd = ([lo, hi]: RangeValue, min: number, max: number): 'lo' | 'hi' =>
  lo - min > max - hi ? 'lo' : 'hi';

/**
 * Pinned, never swapped: the handle you are holding stays the handle you are holding. One let go where
 * it stood (`thumbAt`) changes nothing: a typed end keeps its figure, and a pair the wrong way round stays.
 */
export function pinnedPair(
  end: 'lo' | 'hi',
  next: number,
  pair: RangeValue,
  track: Track,
  step: number,
): RangeValue {
  const [lo, hi] = pair;
  if (next === thumbAt(end === 'lo' ? lo : hi, track, step)) return pair;
  return end === 'lo' ? [Math.min(next, hi), hi] : [lo, Math.max(next, lo)];
}

/** What each box takes: up to its partner, or with `free` ends any number. */
export function boxWindows(
  [lo, hi]: RangeValue,
  { min, max }: Track,
  ends: RangeFieldProps['ends'],
): { readonly lo: Track; readonly hi: Track } {
  if (ends !== 'free') return { lo: { min, max: hi }, hi: { min: lo, max } };
  const any = { min: Number.NEGATIVE_INFINITY, max: Number.POSITIVE_INFINITY };
  return { lo: any, hi: any };
}

/** The pair to `onInput` while it moves and to `onCommit` once it lands: ordered, but for `free` ends. */
export function reportRange(
  next: RangeValue,
  live: boolean,
  { onInput, onCommit, ends }: Pick<RangeFieldProps, 'onInput' | 'onCommit' | 'ends'>,
): void {
  const pair = ends === 'free' ? next : orderPair(next);
  if (live) onInput?.(pair);
  else onCommit?.(pair);
}

/** "300 W", or whatever `format` says. */
export function formatEnd(
  value: number,
  format?: (value: number) => string,
  unit?: string,
): string {
  if (format !== undefined) return format(value);
  return unit === undefined ? String(value) : `${value} ${unit}`;
}

/** The readout: the span in figures, or `anyLabel` while the pair still covers everything. */
export function rangeReadout(opts: {
  lo: number;
  hi: number;
  min: number;
  max: number;
  anyLabel: TranslatedText | undefined;
  unit?: string;
  format?: (value: number) => string;
}): string {
  const { lo, hi, min, max, anyLabel, unit, format } = opts;
  if (rangeIsAny([lo, hi], min, max)) return anyLabel ?? '';
  const low = format !== undefined ? format(lo) : String(lo);
  return `${low} – ${formatEnd(hi, format, unit)}`;
}

/** A thumb's accessible name: the field's name and the end it holds — "Wattage — From". */
export function thumbName(label: TranslatedText | undefined, end: TranslatedText): string {
  return label === undefined ? end : `${label} — ${end}`;
}

/**
 * A commit-once box: a text that is no figure restores, a figure past the box's window goes to its end.
 * A window with no ends (`free`) takes the figure to the last digit; a bounded one, to the step.
 */
export function commitEnd(draft: string, min: number, max: number, step: number): number | null {
  const typed = readFigure(draft);
  if (typed === null) return null;
  if (min === Number.NEGATIVE_INFINITY && max === Number.POSITIVE_INFINITY) return typed;
  return Math.min(max, Math.max(min, roundToStep(typed, step)));
}
