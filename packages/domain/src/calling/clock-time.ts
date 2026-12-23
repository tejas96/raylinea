/**
 * A time of day on a 24-hour clock, as minutes past midnight — `09:00` is `540`. A market's
 * statutory calling window and its scheduled-send hour are policy numbers,
 * so `clockTime()` and, for a stored row, `clockTimeOfMinutes()` are the only doors in, and a
 * consuming gate can neither compose one nor guess one.
 *
 * Minutes rather than `"HH:MM"` because every rule that reads one COMPARES it: a floor against
 * a tenant's narrowing, a send slot against a window's close. `packages/ui`'s `TimeField` keeps
 * its own lenient parser — that one reads what a person TYPES (`5pm`, `0900`, `9.00`), a
 * different job from a value the platform authors.
 *
 * No date and no zone. The rule fixes the clock this is read on — the TENANT's, one clock for the
 * hour and for the window it sits inside — and the caller holding the tenant applies it.
 */
declare const CLOCK_TIME: unique symbol;

export type ClockTime = number & { readonly [CLOCK_TIME]: 'clock' };

/**
 * The one spelling of a time of day, product-wide: strictly zero-padded `HH:MM` on a 24-hour
 * clock. Exported so the WIRE validates against the same pattern this parser accepts — a second
 * regex beside it would be a second definition of one shape, and the two would drift.
 */
export const CLOCK_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const MINUTES_PER_HOUR = 60;

/**
 * `"09:00"` → `540`. Strictly zero-padded `HH:MM` on a 24-hour clock: the pack's own spelling is
 * canonical, so a lenient parse here would let two spellings of one hour into the data. The only
 * callers are pack literals, so a throw lands at import time in the first test run.
 */
export function clockTime(hhmm: string): ClockTime {
  const match = CLOCK_TIME_PATTERN.exec(hhmm);
  const hours = match?.[1];
  const minutes = match?.[2];
  if (hours === undefined || minutes === undefined) {
    throw new RangeError(`a clock time is 24-hour HH:MM, not ${String(hhmm)}`);
  }
  return (Number(hours) * MINUTES_PER_HOUR + Number(minutes)) as ClockTime;
}

const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

/**
 * `540` → the clock time `540`: the STORED form's door. A pack row holds a clock time as the
 * minutes this type is, so a reader re-mints it here rather than spelling it back to `HH:MM`.
 * A whole number of minutes from midnight up to one minute before the next.
 */
export function clockTimeOfMinutes(minutes: number): ClockTime {
  if (!Number.isInteger(minutes) || minutes < 0 || minutes >= MINUTES_PER_DAY) {
    throw new RangeError(`a clock time is 0 to 1439 minutes past midnight, not ${String(minutes)}`);
  }
  return minutes as ClockTime;
}

/** `540` → `"09:00"` — the spelling `formatTime` renders and `TimeField` carries. */
export function clockTimeHhmm(time: ClockTime): string {
  const hours = Math.floor(time / MINUTES_PER_HOUR);
  const minutes = time % MINUTES_PER_HOUR;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
