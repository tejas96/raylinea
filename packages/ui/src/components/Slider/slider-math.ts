import type { SliderNudge } from './Slider.types';

/**
 * Snap to the step, keeping the step's own decimal precision — 0.1 steps must not accumulate
 * float dust into "1.7000000000000002" on a value a surveyor reads.
 */
export function roundToStep(value: number, step: number): number {
  const decimals = (String(step).split('.')[1] ?? '').length;
  return Number((Math.round(value / step) * step).toFixed(decimals));
}

/** Snap, then hold inside the permitted range. */
export function clampToRange(value: number, min: number, max: number, step: number): number {
  return Math.min(max, Math.max(min, roundToStep(value, step)));
}

/** The value `share` of the way along the track, 0 to 1. */
export function valueAt(
  share: number,
  { min, max, step }: { readonly min: number; readonly max: number; readonly step: number },
): number {
  return clampToRange(min + share * (max - min), min, max, step);
}

/** How far along the track a value stands, 0–100. A track of no length reads as its start, never as NaN. */
function percentAt(value: number, min: number, max: number): number {
  const span = max - min;
  const raw = ((value - min) / (span === 0 ? 1 : span)) * 100;
  return Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0;
}

/** One step from `value` in `direction` (−1 or +1), snapped and held inside the range. */
function nudged(value: number, direction: number, min: number, max: number, step: number): number {
  return clampToRange(value + direction * step, min, max, step);
}

/** A stepper is off when the slider is, or when the value already sits at its end of the range. */
export function stepperOff(
  direction: -1 | 1,
  value: number,
  min: number,
  max: number,
  disabled: boolean,
): boolean {
  return disabled || (direction < 0 ? value <= min : value >= max);
}

/** Where a mark stands along the track, in percent; `null` for one off the track. */
export function placeOf(mark: number, min: number, max: number): number | null {
  return mark < min || mark > max ? null : percentAt(mark, min, max);
}

/** Within half a step a value stands on a tick. */
const ON_TICK = 0.5;

/**
 * − or + where the track has named ticks: the next tick beyond the value that way; `null` past
 * the last, so the stepper rests.
 */
function tickNudged(
  value: number,
  direction: number,
  ticks: readonly { readonly value: number }[],
  step: number,
): number | null {
  const near = step * ON_TICK;
  const values = ticks.map((tick) => tick.value).sort((a, b) => a - b);
  const next =
    direction > 0
      ? values.find((tick) => tick > value + near)
      : values.reverse().find((tick) => tick < value - near);
  return next ?? null;
}

/**
 * Where − or + takes the value: to the next tick where the track has them and `nudge` follows them,
 * else by one step; `null` past the last tick.
 */
export function stepped(
  value: number,
  direction: -1 | 1,
  track: {
    readonly ticks: readonly { readonly value: number }[] | undefined;
    readonly nudge: SliderNudge;
    readonly min: number;
    readonly max: number;
    readonly step: number;
  },
): number | null {
  const { ticks, nudge, min, max, step } = track;
  if (nudge === 'step' || ticks === undefined || ticks.length === 0) {
    return nudged(value, direction, min, max, step);
  }
  return tickNudged(value, direction, ticks, step);
}

/** A tick on the track, with its place in percent. */
export interface TickOnTrack<Tick> {
  readonly tick: Tick;
  readonly percent: number;
}

/** The ticks on the track, each with its place in percent; a tick off the track is left out. */
export function ticksOnTrack<Tick extends { readonly value: number }>(
  ticks: readonly Tick[] | undefined,
  min: number,
  max: number,
): TickOnTrack<Tick>[] {
  return (ticks ?? []).flatMap((tick) => {
    const percent = placeOf(tick.value, min, max);
    return percent === null ? [] : [{ tick, percent }];
  });
}

/**
 * Where each tick's word starts on its row, so none touches another or leaves the row: each centred
 * under its tick where it can; words that would touch move apart as one group, centred where their
 * ticks are, `gap` kept between two, and the group kept inside the row. `centres` and `widths` in the
 * ticks' order along the track; a group wider than the row starts at the row's start and runs past
 * its end, still with no two words touching.
 */
export function wordsApart(
  centres: readonly number[],
  widths: readonly number[],
  row: number,
  gap: number,
): number[] {
  /**
   * Words side by side from `first`: `shift` sums, over its words, the group start that puts each at its
   * own place; `shift / count` is the start they want on average.
   */
  interface Group {
    readonly first: number;
    readonly count: number;
    readonly wide: number;
    readonly shift: number;
  }
  const wide = (i: number) => widths[i] ?? 0;
  const startOf = ({ count, wide: w, shift }: Group) =>
    Math.max(0, Math.min(shift / count, row - w));
  const groups: Group[] = [];
  centres.forEach((centre, i) => {
    let group: Group = { first: i, count: 1, wide: wide(i), shift: centre - wide(i) / 2 };
    for (let before = groups.at(-1); before !== undefined; before = groups.at(-1)) {
      if (startOf(before) + before.wide + gap <= startOf(group)) break;
      groups.pop();
      // Each word of the later group sits that much farther along inside the joined one.
      const along = before.wide + gap;
      group = {
        first: before.first,
        count: before.count + group.count,
        wide: along + group.wide,
        shift: before.shift + group.shift - along * group.count,
      };
    }
    groups.push(group);
  });
  const lefts: number[] = [];
  for (const group of groups) {
    let at = startOf(group);
    for (let i = group.first; i < group.first + group.count; i++) {
      lefts.push(at);
      at += wide(i) + gap;
    }
  }
  return lefts;
}
