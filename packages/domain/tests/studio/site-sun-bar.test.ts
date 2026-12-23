import { describe, expect, it } from 'vitest';
import { localMinutes } from '../../src/format/zone';
import { siteDayOf, siteTimeZoneOf, sunIsUp } from '../../src/studio/site-sun';
import { compassPointOf, sunBarViewOf } from '../../src/studio/site-sun-bar';
import { sunPickDay, sunPickOpened, sunPickSlid } from '../../src/studio/site-sun-pick';

/**
 * The sun bar: the day chips for each half of the globe, the
 * day line on the site's own clock, the polar night, and play.
 */

const SANGLI = { latitude: 16.85, longitude: 74.58 };
const SYDNEY = { latitude: -33.87, longitude: 151.21 };
const JAKARTA = { latitude: -6.2, longitude: 106.8 };
const TROMSO = { latitude: 69.65, longitude: 18.96 };
const KOLKATA = 'Asia/Kolkata';
/** 26 Nov 2026, 12:00 in India. */
const NOON_IN_INDIA = Date.UTC(2026, 10, 26, 6, 30);
const clockIn = (timeZone: string, atMs: number) => {
  const minutes = localMinutes(atMs, timeZone);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
};

describe('the site’s clock and compass', () => {
  it.each([
    ['a named zone is kept', 'Asia/Kolkata', 74, 'Asia/Kolkata'],
    ['at sea east of Greenwich', null, 75, 'Etc/GMT-5'],
    ['at sea west of it', null, -120, 'Etc/GMT+8'],
    ['at sea on it', null, 7, 'Etc/UTC'],
    ['by the date line, east', null, 179, 'Etc/GMT-12'],
    ['by the date line, west', null, -179, 'Etc/GMT+12'],
  ])('%s', (_, zone, longitude, expected) => {
    expect(siteTimeZoneOf(zone, longitude)).toBe(expected);
  });

  it('the site’s day is its own clock’s: 20:00 UTC is the next day in India', () => {
    expect(siteDayOf(KOLKATA, Date.UTC(2026, 10, 26, 20))).toEqual({
      year: 2026,
      month: 11,
      day: 27,
    });
  });

  it.each([
    [0, 'n'],
    [22.4, 'n'],
    [22.5, 'ne'],
    [127, 'se'],
    [180, 's'],
    [337.4, 'nw'],
    [337.5, 'n'],
    [-10, 'n'],
  ])('%s° is %s', (azimuth, point) => {
    expect(compassPointOf(azimuth)).toBe(point);
  });
});

describe('the day picked', () => {
  it('opens on today at the site’s now while the sun is up', () => {
    expect(sunPickOpened(SANGLI, KOLKATA, NOON_IN_INDIA)).toEqual({
      day: 'today',
      atMs: NOON_IN_INDIA,
    });
  });

  it('opens at night on the middle of today’s sun', () => {
    const night = Date.UTC(2026, 10, 26, 17, 30);
    const pick = sunPickOpened(SANGLI, KOLKATA, night);
    expect(clockIn(KOLKATA, pick.atMs)).toMatch(/^12:/);
  });

  it('another day keeps the clock time', () => {
    const today = sunPickOpened(SANGLI, KOLKATA, Date.UTC(2026, 10, 26, 3, 30));
    const winter = sunPickDay(today, 'winter', SANGLI, KOLKATA, NOON_IN_INDIA);
    expect(winter.day).toBe('winter');
    expect(clockIn(KOLKATA, winter.atMs)).toBe('09:00');
  });

  it('a clock time before that day’s sunrise lands on its sunrise', () => {
    const early = { day: 'summer' as const, atMs: Date.UTC(2026, 5, 21, 0, 30) };
    const winter = sunPickDay(early, 'winter', SANGLI, KOLKATA, NOON_IN_INDIA);
    const view = sunBarViewOf(winter, SANGLI, KOLKATA, NOON_IN_INDIA);
    expect(view.line?.minutes).toBe(0);
  });

  it.each([
    ['before sunrise', -30, 0],
    ['on the line', 90, 90],
    ['after sunset', 99_999, null],
  ])('a slide %s is kept on the line', (_, minutes, expected) => {
    const pick = sunPickOpened(SANGLI, KOLKATA, NOON_IN_INDIA);
    const line = sunBarViewOf(pick, SANGLI, KOLKATA, NOON_IN_INDIA).line;
    if (line === null) throw new Error('no line');
    const slid = sunBarViewOf(sunPickSlid(pick, line, minutes), SANGLI, KOLKATA, NOON_IN_INDIA);
    expect(slid.line?.minutes).toBe(expected ?? line.spanMinutes);
  });
});

describe('the handle at the line’s end', () => {
  it('a slide to the line’s last whole minute lands on sunset: the handle reaches the end it reads', () => {
    const pick = sunPickOpened(SANGLI, KOLKATA, NOON_IN_INDIA);
    const line = sunBarViewOf(pick, SANGLI, KOLKATA, NOON_IN_INDIA).line;
    if (line === null) throw new Error('no line');
    // The day is not a whole count of minutes long, and the handle moves a minute a step.
    expect(line.spanMinutes % 1).not.toBe(0);
    const last = Math.floor(line.spanMinutes);
    expect(sunPickSlid(pick, line, last).atMs).toBe(line.toMs);
    expect(sunPickSlid(pick, line, last - 1).atMs).toBe(line.fromMs + (last - 1) * 60_000);
  });
});

describe('the day’s view', () => {
  it('Sangli in winter: 21 Dec, sunrise near 7:00, the sun in the south-east at 9:00', () => {
    const pick = { day: 'winter' as const, atMs: Date.UTC(2026, 11, 21, 3, 30) };
    const view = sunBarViewOf(pick, SANGLI, KOLKATA, NOON_IN_INDIA);
    expect(view.date).toEqual({ year: 2026, month: 12, day: 21 });
    expect(view.line?.rise.hour).toBe(6);
    expect(view.stands?.point).toBe('se');
    expect(view.line?.ticks.every((tick) => tick.at.minute === 0)).toBe(true);
    expect(view.hours.length).toBeGreaterThan(3);
  });

  it('Sydney: Winter is 21 June, and its noon sun stands in the north', () => {
    const view = sunBarViewOf(
      { day: 'winter', atMs: Date.UTC(2026, 5, 21, 2) },
      SYDNEY,
      'Australia/Sydney',
      NOON_IN_INDIA,
    );
    expect(view.date.month).toBe(6);
    expect(view.stands?.point).toBe('n');
  });

  it('near the equator the chips are dates', () => {
    const view = sunBarViewOf(
      { day: 'today', atMs: NOON_IN_INDIA },
      JAKARTA,
      'Asia/Jakarta',
      NOON_IN_INDIA,
    );
    expect(view.chips.map((chip) => chip.key)).toEqual(['june', 'december', 'equinox', 'today']);
  });

  it('Tromsø on 21 Dec: the sun stays down — no line, no sun, no path', () => {
    const view = sunBarViewOf(
      { day: 'winter', atMs: Date.UTC(2026, 11, 21, 11) },
      TROMSO,
      'Europe/Oslo',
      NOON_IN_INDIA,
    );
    expect(view.light).toBe('polar_night');
    expect([view.line, view.sun, view.path.length]).toEqual([null, null, 0]);
  });
});

/** 21 Dec 2026, 12:00 in India: today is the winter day. */
const WINTER_NOON_IN_INDIA = Date.UTC(2026, 11, 21, 6, 30);

describe('the other days’ paths, as ghosts (S2.2, R15)', () => {
  it.each([
    [
      'Sangli on 26 Nov, Today picked: the three seasons',
      SANGLI,
      KOLKATA,
      'today',
      NOON_IN_INDIA,
      ['winter', 'summer', 'equinox'],
    ],
    [
      'Sangli, Summer picked: Winter, Equinox and Today',
      SANGLI,
      KOLKATA,
      'summer',
      NOON_IN_INDIA,
      ['winter', 'equinox', 'today'],
    ],
    [
      'today is the winter day, Today picked: one path for it, not two',
      SANGLI,
      KOLKATA,
      'today',
      WINTER_NOON_IN_INDIA,
      ['summer', 'equinox'],
    ],
    [
      'today is the winter day, Summer picked: Winter and Today drawn once',
      SANGLI,
      KOLKATA,
      'summer',
      WINTER_NOON_IN_INDIA,
      ['winter', 'equinox'],
    ],
    [
      'Tromsø, Summer picked: no ghost where the sun stays down',
      TROMSO,
      'Europe/Oslo',
      'summer',
      WINTER_NOON_IN_INDIA,
      ['equinox'],
    ],
  ] as const)('%s', (_, place, zone, day, nowMs, ghosts) => {
    const view = sunBarViewOf({ day, atMs: nowMs }, place, zone, nowMs);
    expect(view.ghosts.map((ghost) => ghost.day)).toEqual(ghosts);
    expect(view.ghosts.every((ghost) => ghost.path.length > 1)).toBe(true);
    expect(
      view.ghosts.every((ghost) => ghost.path.every((at) => sunIsUp(at.elevationDegrees))),
    ).toBe(true);
  });

  it('the polar night picked still shows the days that have a sun', () => {
    const view = sunBarViewOf(
      { day: 'winter', atMs: Date.UTC(2026, 11, 21, 11) },
      TROMSO,
      'Europe/Oslo',
      NOON_IN_INDIA,
    );
    expect(view.path).toHaveLength(0);
    // 26 Nov is Tromsø's last day with a sunrise: by the one horizon it has a path too.
    expect(view.ghosts.map((ghost) => ghost.day)).toEqual(['summer', 'equinox', 'today']);
  });
});
