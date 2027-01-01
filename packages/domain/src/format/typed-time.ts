import { asciiDigits } from './digits';
import type { FormatPack } from './pack';

/** The times of a day a field offers: every `step` minutes from one time to another, both `HH:mm`. */
export interface TimeSlots {
  readonly step: number;
  readonly from: string;
  readonly to: string;
}

/** An hour and, where they were typed, the minutes or the first digit of them. */
interface Reading {
  readonly hour: number;
  readonly minutes: string;
}

/** `9`, `9:30`, `9.30`, `9h30`, `930`, `0930`, `9 pm`, `9:30p.m.` */
const TYPED = /^(\d{1,4})(?:[:.h\s]([0-5]?\d?))?\s*(?:([ap])\.?\s?(?:m\.?)?)?$/i;
/** A visit is made by day, so a bare `3` is the afternoon and a bare `9` the morning. */
const DAY = { from: 7, to: 18 } as const;

const two = (part: number) => String(part).padStart(2, '0');
const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const written = (minutes: number) => `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;

/** Three or four digits with nothing between them are an hour and its minutes. */
function cut(digits: string, after: string | undefined): readonly [string, string] {
  return digits.length > 2 ? [digits.slice(0, -2), digits.slice(-2)] : [digits, after ?? ''];
}

/** The hours a typed one can be: two on a 12-hour clock, where nothing says which. */
function hoursOf(pack: FormatPack, hour: string, half: string | undefined): readonly number[] {
  const typed = Number(hour);
  if (typed > 23) return [];
  const onDial = typed >= 1 && typed <= 12;
  if (!onDial) return [typed];
  const [morning, evening] = [typed % 12, (typed % 12) + 12];
  if (half !== undefined) return [half.toLowerCase() === 'a' ? morning : evening];
  if (pack.clock === '24h' || hour.startsWith('0')) return [typed];
  const byDay = morning >= DAY.from && morning <= DAY.to;
  return byDay ? [morning, evening] : [evening, morning];
}

function readingsOf(pack: FormatPack, typed: string): readonly Reading[] {
  const match = TYPED.exec(asciiDigits(typed).trim());
  if (match === null) return [];
  const [, digits = '', after, half] = match;
  const [hour, minutes] = cut(digits, after);
  if (Number(minutes) > 59) return [];
  return hoursOf(pack, hour, half).map((at) => ({ hour: at, minutes }));
}

/**
 * **The times a person can mean by what they typed**, the likeliest first, as `HH:mm`. Nothing typed is
 * every slot. An hour, or an hour and its minutes, is that time, on a slot or not. A time outside the
 * slots' two ends is never offered.
 */
export function timesFor(pack: FormatPack, typed: string, slots: TimeSlots): readonly string[] {
  const { step, from, to } = slots;
  const last = minutesOf(to);
  const every: string[] = [];
  for (let at = minutesOf(from); at <= last; at += step) every.push(written(at));
  if (typed.trim() === '') return every;
  return readingsOf(pack, typed)
    .flatMap(({ hour, minutes }) => {
      const typedSoFar = `${two(hour)}:${minutes}`;
      const offered = every.filter((slot) => slot.startsWith(typedSoFar));
      // `9:1` can be the start of 9:15: a slot is the better guess.
      if (minutes.length === 1 && offered.length > 0) return offered;
      return [...new Set([typedSoFar.padEnd('HH:mm'.length, '0'), ...offered])];
    })
    .filter((time) => time >= from && time <= to);
}
