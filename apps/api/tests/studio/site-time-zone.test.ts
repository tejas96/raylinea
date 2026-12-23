import { zoneOffsetMinutes } from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { siteTimeZoneAt } from '../../src/modules/studio/internal/site-time-zone';

/**
 * Every land site gets a real clock (S2.1, R18): the sun bar's times and the chart's
 * shade times are read on it, summer time and odd offsets included. The boundaries give places
 * that have kept one clock since 1970 one name (Nairobi reads as Asia/Riyadh), so the test holds
 * the clock each site reads in January and in July, not the name.
 */
const JANUARY = Date.parse('2026-01-15T12:00:00Z');
const JULY = Date.parse('2026-07-15T12:00:00Z');
const MINUTES_PER_HOUR = 60;
const DIGITS = 2;

/** A pin written as "latitude longitude". */
const pinOf = (at: string) => {
  const [latitude = Number.NaN, longitude = Number.NaN] = at.split(' ').map(Number);
  return { latitude, longitude };
};
/** A clock's offset as it is written: +05:30, −03:30 as -03:30. */
const written = (minutes: number) => {
  const whole = Math.abs(minutes);
  const pad = (n: number) => String(n).padStart(DIGITS, '0');
  return `${minutes < 0 ? '-' : '+'}${pad(Math.floor(whole / MINUTES_PER_HOUR))}:${pad(whole % MINUTES_PER_HOUR)}`;
};

describe('the site’s own clock, from its pin', () => {
  it.each([
    ['Sangli', '16.837 74.597', '+05:30', '+05:30'],
    ['Kathmandu, a quarter-hour zone', '27.717 85.324', '+05:45', '+05:45'],
    ['Adelaide, a half-hour zone with summer time', '-34.929 138.601', '+10:30', '+09:30'],
    ['St John’s, half an hour behind its neighbours', '47.561 -52.713', '-03:30', '-02:30'],
    ['the Chatham Islands, three quarters of an hour', '-43.954 -176.56', '+13:45', '+12:45'],
    ['Munich, summer time', '48.137 11.576', '+01:00', '+02:00'],
    ['Nairobi', '-1.292 36.822', '+03:00', '+03:00'],
    ['Tromsø, inside the Arctic circle', '69.649 18.956', '+01:00', '+02:00'],
    ['Ushuaia, the far south', '-54.801 -68.303', '-03:00', '-03:00'],
    ['Dubai', '25.205 55.271', '+04:00', '+04:00'],
  ])('%s', (_, at, january, july) => {
    const zone = siteTimeZoneAt(pinOf(at)) ?? '';
    expect(zone).not.toMatch(/^(Etc\/|$)/);
    expect(written(zoneOffsetMinutes(zone, JANUARY))).toBe(january);
    expect(written(zoneOffsetMinutes(zone, JULY))).toBe(july);
  });

  it('at sea: the zone of its hour of longitude', () => {
    expect(siteTimeZoneAt(pinOf('-30 -120'))).toBe('Etc/GMT+8');
  });
});
