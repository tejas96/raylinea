import type { ClockTime } from '../calling/clock-time';
import { clockTime } from '../calling/clock-time';
import type { CallingRulesPack } from '../calling/pack';
import { localMinutes, nextLocalTime } from '../format/zone';

/**
 * When a push falls due.
 *
 * The RECORD is never held — it is the truth and lands at emit. Only the push waits,
 * and it waits whatever the type's urgency: where an immediate type ever fires inside
 * the window, the push holds and the record stands, so no staff notification wakes a phone at
 * night. Urgency decides grouping (`centre.ts`), never this.
 *
 * Pure: the instant is handed in as epoch milliseconds, never read from a clock and never
 * constructed — `new Date(…)` is how a clock read gets into this package and the spelling is
 * banned outright (`packages/domain/CLAUDE.md`). The window is the tenant's own, read in the
 * tenant's own timezone: the same instant answers differently for two tenants, which
 * is the point.
 */

/**
 * The hours a tenant's staff are not to be pushed, on the tenant's own clock.
 *
 * `ClockTime` is minutes past midnight and carries no zone, so this is compared as one number.
 * Unlike a `CallingWindow` it may CROSS midnight, which is the ordinary shape of a night.
 * Equal ends mean the tenant keeps no quiet hours at all.
 */
export interface QuietWindow {
  readonly start: ClockTime;
  readonly end: ClockTime;
}

/** The tenant's own clock, which decides when a push may sound. */
export interface TenantQuietHours {
  readonly window: QuietWindow;
  readonly timezone: string;
}

/** No quiet hours at all: a window with no length holds nothing. */
const ALWAYS_AUDIBLE: QuietWindow = { start: clockTime('00:00'), end: clockTime('00:00') };

/**
 * The market's default: the hours OUTSIDE its lawful calling window.
 *
 * Derived rather than authored:
 * agent calls run in the market's lawful calling window, so the window a market already declares
 * IS its statement of when a person may be contacted. A second number beside it could only
 * disagree with it.
 *
 * A market that declares NO voice ruleset declares no such hours, so the product holds nothing
 * back and a tenant that wants a window sets one. Inventing a night for it would be inventing
 * the very number this function exists to avoid.
 */
export function marketQuietHours(rules: CallingRulesPack): QuietWindow {
  if (!rules.voice.declared) return ALWAYS_AUDIBLE;
  const lawful = rules.voice.promotionalWindow.value;
  return { start: lawful.closes, end: lawful.opens };
}

/** Whether a local time falls inside the window, which may cross midnight. */
function insideWindow(minutes: number, window: QuietWindow): boolean {
  const { start, end } = window;
  if (start === end) return false;
  return start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
}

/**
 * The instant this notification's push becomes due — `emittedAt` unless the tenant's quiet window
 * holds it, in which case the window's end.
 */
export function pushDueAt(emittedAt: number, window: QuietWindow, timezone: string): number {
  if (!insideWindow(localMinutes(emittedAt, timezone), window)) return emittedAt;
  return nextLocalTime(emittedAt, window.end, timezone);
}
