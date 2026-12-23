import { sceneLightOf, sunBarAt, sunBarDayOf, sunBarViewOf, towardSunOf } from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { sceneLightViewOf, sunSkyDayOf, sunSkyNowOf } from '../../src/react/sun-sky-view';

/**
 * The sun's scene as the 3D draws it (S2.2): every point a step toward the sun; the
 * day picked solid with its hours, the other days as ghosts; LiDAR stays dark (R11).
 */
const SANGLI = { latitude: 16.85, longitude: 74.58 };
const NOON_IN_INDIA = Date.UTC(2026, 10, 26, 6, 30);
// One day, worked once (as the studio's hook holds it), at two of its moments.
const today = sunBarDayOf('today', SANGLI, 'Asia/Kolkata', NOON_IN_INDIA);
const view = sunBarAt(today, NOON_IN_INDIA, SANGLI, 'Asia/Kolkata');
const later = sunBarAt(today, NOON_IN_INDIA + 3_600_000, SANGLI, 'Asia/Kolkata');

describe('the day’s part of the sun’s scene: its path, its ghosts and its hour dots', () => {
  it('the day picked: its path a step toward the sun at each point; three ghosts; the path’s noon', () => {
    const day = sunSkyDayOf(view, false, 2);
    expect(day.path).toHaveLength(view.path.length);
    expect(day.path[6]).toEqual(
      towardSunOf(view.path[6] ?? { azimuthDegrees: 0, elevationDegrees: 0 }),
    );
    expect(day.ghosts.map((ghost) => ghost.day)).toEqual(['winter', 'summer', 'equinox']);
    // The sun's view frames the path from its highest sun: due south at Sangli in November.
    expect(day.noon?.azimuthDegrees).toBeCloseTo(180, -1);
    expect(day.noon?.elevationDegrees).toBe(
      Math.max(...view.path.map((at) => at.elevationDegrees)),
    );
    expect(day.ghosts.every((ghost) => ghost.path.every(([, up]) => up >= 0))).toBe(true);
  });

  it.each([
    ['every second hour on a wide screen', 2],
    ['every third on a phone', 3],
  ])('the hour dots (B5): %s, each a step toward that hour’s sun', (_, every) => {
    const { dots } = sunSkyDayOf(view, false, every);
    const hours = view.hours.filter((hour) => hour.at.hour % every === 0);
    expect(dots.length).toBeGreaterThan(1);
    expect(dots).toEqual(hours.map((hour) => towardSunOf(hour)));
  });

  it('is the same for every moment of the day: a play draws the paths once (B2)', () => {
    expect(later.path).toBe(view.path);
    expect(later.ghosts).toBe(view.ghosts);
    expect(later.hours).toBe(view.hours);
    expect(sunSkyDayOf(later, false, 2)).toEqual(sunSkyDayOf(view, false, 2));
  });

  it('at sunset the path’s end stands on the ground’s line, never under it (B4)', () => {
    const day = sunSkyDayOf(view, false, 2);
    expect(day.path[day.path.length - 1]?.[1]).toBe(0);
    expect(day.path.every(([, up]) => up >= 0)).toBe(true);
  });

  it('LiDAR stays dark: no path, no ghost, no dot', () => {
    const day = sunSkyDayOf(view, true, 2);
    expect([day.noon, day.path.length, day.ghosts.length, day.dots.length]).toEqual([
      null,
      0,
      0,
      0,
    ]);
  });
});

describe('the moment’s part: the sun, its time and the sky', () => {
  it('the sun: a step toward it, as warm as its light, with the time that rides on it (B5)', () => {
    const now = sunSkyNowOf(view, false);
    expect(now.sun?.toward).toEqual(
      towardSunOf(view.sun ?? { azimuthDegrees: 0, elevationDegrees: 0 }),
    );
    expect(now.sun?.warmth).toBe(sceneLightOf(view.sun?.elevationDegrees ?? 0).warmth);
    expect(now.sun?.at.hhmm).toBe('12:00');
    expect(sunSkyNowOf(later, false).sun?.at.hhmm).toBe('13:00');
  });

  it('at sunset the disc stands on the ground’s line, never under it (B4)', () => {
    const set = sunBarViewOf(
      { day: 'today', atMs: view.line?.toMs ?? 0 },
      SANGLI,
      'Asia/Kolkata',
      NOON_IN_INDIA,
    );
    expect(set.sun?.elevationDegrees).toBeLessThan(0);
    expect(sunSkyNowOf(set, false).sun?.toward[1]).toBe(0);
  });

  it('through the middle of the day the sky is one and the same: nothing to draw again (B2)', () => {
    expect(sunSkyNowOf(view, false).sky).toEqual({ from: 'dawn', to: 'day', share: 1 });
    expect(sunSkyNowOf(later, false).sky).toBe(sunSkyNowOf(view, false).sky);
  });

  it('LiDAR stays dark: no disc, no sky of its own', () => {
    expect(sunSkyNowOf(view, true)).toEqual({ sun: null, sky: null });
  });
});

describe('the sky and the light (S2.3)', () => {
  it('a sun set 1° under the west: lit from the west just over the horizon, warm, no shade', () => {
    const light = sceneLightViewOf({ azimuthDegrees: 250, elevationDegrees: -1 });
    expect(light.toward).toEqual(towardSunOf({ azimuthDegrees: 250, elevationDegrees: 2 }));
    expect([light.warmth, light.shade, light.up]).toEqual([1, 0, false]);
  });

  it('a high sun lights from where it stands', () => {
    const sun = { azimuthDegrees: 180, elevationDegrees: 50 };
    expect(sceneLightViewOf(sun).toward).toEqual(towardSunOf(sun));
  });
});
