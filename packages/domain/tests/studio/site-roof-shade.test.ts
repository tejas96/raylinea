import { describe, expect, it } from 'vitest';
import { roofDayShadeOf, roofShadeEyesOf, roofSkylinesOf } from '../../src/studio/site-roof-shade';
import { chartEyeOf, SUN_EYE_M } from '../../src/studio/site-sun-blockers';
import { sunDayShadeBy, sunDayShadeOf } from '../../src/studio/site-sun-chart';
import { seenFrom } from '../../src/studio/site-sunlight';
import { blockersOver, boxOf, gridOf, inBox } from './site-support';

/**
 * A roof's shade on one day, read over the whole roof (roof step S1): when any part
 * of it is in shade and when all of it is — never the middle alone, which a corner's shade misses.
 */

const SANGLI = { latitude: 16.85, longitude: 74.58 };
const ZONE = 'Asia/Kolkata';
const DECEMBER = { year: 2026, month: 12, day: 21 };
const square = boxOf(-4, -4, 4, 4);
/** A wall from 6 m to 9 m south of the roof's middle, right across, this high. */
const wallOf = (heightM: number) => (p: { east: number; north: number }) =>
  inBox(-30, -9, 30, -6)(p) ? heightM : 0;
const minutes = (clock: { hour: number; minute: number }) => clock.hour * 60 + clock.minute;
const lasts = (
  shade: readonly { from: Parameters<typeof minutes>[0]; to: Parameters<typeof minutes>[0] }[],
) => shade.reduce((sum, stretch) => sum + minutes(stretch.to) - minutes(stretch.from), 0);

const dayOver = (heightOf: Parameters<typeof gridOf>[2], corners = square, topM = 3) => {
  const blockers = blockersOver(gridOf(80, 0.5, heightOf), [{ corners, topM }]);
  const eyes = roofShadeEyesOf(blockers, 0, corners);
  const shade = roofDayShadeOf({
    skylines: roofSkylinesOf(blockers, eyes),
    place: SANGLI,
    timeZone: ZONE,
    on: DECEMBER,
  });
  const eye = chartEyeOf(blockers, 0, corners, { east: 0, north: 0 });
  if (eye === null) throw new Error('no eye');
  const middle = sunDayShadeOf({
    skyline: seenFrom(blockers, eye),
    place: SANGLI,
    timeZone: ZONE,
    on: DECEMBER,
  });
  return { eyes, shade, middle };
};

describe('the eyes a roof’s shade is read from', () => {
  it('a small roof is read every metre, a panel’s height over its deck', () => {
    const { eyes } = dayOver(() => 0);
    expect(eyes).toHaveLength(64);
    expect(eyes[0]).toMatchObject({ east: -3.5, north: -3.5 });
    expect(eyes[0]?.height).toBeCloseTo(3 + SUN_EYE_M, 9);
  });

  it('a wide roof is read on a wider grid, from edge to edge, by no more eyes', () => {
    const wide = boxOf(-20, -10, 20, 10);
    const { eyes } = dayOver(() => 0, wide);
    expect(eyes.length).toBeLessThanOrEqual(64);
    expect(eyes.length).toBeGreaterThan(40);
    const easts = eyes.map((eye) => eye.east);
    const norths = eyes.map((eye) => eye.north);
    expect(Math.min(...easts)).toBeLessThan(-17);
    expect(Math.max(...easts)).toBeGreaterThan(17);
    expect(Math.min(...norths)).toBeLessThan(-7);
    expect(Math.max(...norths)).toBeGreaterThan(7);
  });

  it('an L-shaped roof has no eye in the corner it leaves out', () => {
    const ell = [
      { east: -4, north: -4 },
      { east: 4, north: -4 },
      { east: 4, north: 0 },
      { east: 0, north: 0 },
      { east: 0, north: 4 },
      { east: -4, north: 4 },
    ];
    const { eyes } = dayOver(() => 0, ell);
    expect(eyes).toHaveLength(48);
    expect(eyes.some((eye) => eye.east > 0 && eye.north > 0)).toBe(false);
  });
});

describe('a roof’s shade on one day, the whole roof read', () => {
  it('open ground round it: no part of the roof is in shade', () => {
    const { shade } = dayOver(() => 0);
    expect(shade).toEqual({ part: [], whole: [] });
  });

  it('a wall to the south shades the near edge all day and the far edge only while the sun is low', () => {
    const { shade, middle } = dayOver(wallOf(10));
    // The edge by the wall never sees the December sun: some part is in shade from sunrise to sunset.
    expect(shade.part).toHaveLength(1);
    expect(shade.part[0]).toMatchObject({ fromShare: 0, toShare: 1 });
    // The far edge is clear at noon: all of the roof is in shade only early and late.
    expect(shade.whole).toHaveLength(2);
    expect(shade.whole[0]?.fromShare).toBe(0);
    expect(shade.whole[1]?.toShare).toBe(1);
    // The middle alone reads less shade than some part has, and more than all of it has.
    expect(lasts(shade.part)).toBeGreaterThan(lasts(middle) + 60);
    expect(lasts(middle)).toBeGreaterThan(lasts(shade.whole) + 30);
  });

  it('a wall that hides the sun from every eye all day: the part and the whole are one', () => {
    const { shade } = dayOver(wallOf(60));
    expect(shade.part).toHaveLength(1);
    expect(shade.whole).toEqual(shade.part);
  });

  it('shade at the day’s last moment alone has no length: it is no stretch to say', () => {
    const moments: number[] = [];
    const all = sunDayShadeBy({
      place: SANGLI,
      timeZone: ZONE,
      on: DECEMBER,
      shaded: (point) => moments.push(point.atMs) < 0,
    });
    expect(all).toEqual([]);
    const sorted = [...new Set(moments)].sort((a, b) => a - b);
    const last = sorted[sorted.length - 1];
    const lastTwo = sorted[sorted.length - 2];
    const day = (shaded: (atMs: number) => boolean) =>
      sunDayShadeBy({
        place: SANGLI,
        timeZone: ZONE,
        on: DECEMBER,
        shaded: (point) => shaded(point.atMs),
      });
    expect(day((atMs) => atMs === last)).toEqual([]);
    // From the moment before the last, it is a stretch: 5 minutes to sunset.
    expect(day((atMs) => atMs === last || atMs === lastTwo)).toHaveLength(1);
  });

  it('a roof with no eye on the map has no shade to say', () => {
    const shade = roofDayShadeOf({ skylines: [], place: SANGLI, timeZone: ZONE, on: DECEMBER });
    expect(shade).toEqual({ part: [], whole: [] });
  });
});
