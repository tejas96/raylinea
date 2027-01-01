/**
 * What a wall clock reads at an instant, in a named zone — the ONE place that asks.
 * It lives in the format slice with the rest of the date and time implementation
 * because `Intl` is the implementation: a second one anywhere else is the drift the rule forbids,
 * and the format invariant refuses it.
 *
 * Pure: the instant arrives as epoch milliseconds and no `Date` is constructed
 * (`packages/domain/CLAUDE.md`).
 */

/** One calendar day on a clock with no daylight shift. */
export const MS_PER_DAY = 24 * 60 * 60 * 1_000;

/** Minutes past local midnight at this instant, on that zone's clock. */
export function localMinutes(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(instant);
  /* Every part asked for above is present, so the lookup always finds one. */
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  /* `en-GB` under `hour12: false` is an h23 cycle: midnight reads 00, never 24. */
  return read('hour') * 60 + read('minute');
}
