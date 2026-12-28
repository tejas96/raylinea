import { siteClockOf } from './site-sun';

/** What the site's own clock reads at a moment of its sun. */
export interface SunClock {
  readonly hour: number;
  readonly minute: number;
  /** `09:05`: the clock as the market's time format reads it. */
  readonly hhmm: string;
}

const pad = (value: number) => String(value).padStart(2, '0');

export function sunClockOf(timeZone: string, atMs: number): SunClock {
  const { hour, minute } = siteClockOf(timeZone, atMs);
  return { hour, minute, hhmm: `${pad(hour)}:${pad(minute)}` };
}
