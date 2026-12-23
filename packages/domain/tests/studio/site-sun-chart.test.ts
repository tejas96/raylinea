import { describe, expect, it } from 'vitest';
import type { HeightGrid } from '../../src/studio/site-grid';
import { type CalendarDay, siteMidnightMs, sunPathOf } from '../../src/studio/site-sun';
import { chartEyeOf } from '../../src/studio/site-sun-blockers';
import { sunChartOf, sunDayShadeOf } from '../../src/studio/site-sun-chart';
import { sunChartRoofOf } from '../../src/studio/site-sun-shown';
import { blockersOver } from './site-support';

/**
 * The sun chart: a wall south of the roof shades the winter sun
 * at noon in India and never June's, which crosses to the north; far hills shade sunrise and sunset.
 */

const SANGLI = { latitude: 16.85, longitude: 74.58 };
const STEP = 0.5;
const SIDE = 160;

/** 80 m of flat ground about the roof, with a 20 m wall from 5 m to 10 m south of it. */
function wallSouth(heightM: number): HeightGrid {
  const heights = new Float32Array(SIDE * SIDE);
  for (let r = 0; r < SIDE; r += 1) {
    const north = -40 + (r + 0.5) * STEP;
    for (let c = 0; c < SIDE; c += 1) {
      if (north > -10 && north < -5) heights[r * SIDE + c] = heightM;
    }
  }
  return { west: -40, south: -40, stepM: STEP, cols: SIDE, rows: SIDE, heights };
}

const ROOF = [
  { east: -2, north: -2 },
  { east: 2, north: -2 },
  { east: 2, north: 2 },
  { east: -2, north: 2 },
];

/** The chart from a roof's middle on a model of `grid`, with `roofs` drawn (the first is read). */
function chartOver(
  grid: HeightGrid,
  roofs: readonly { readonly corners: typeof ROOF; readonly topM: number }[],
  farDeg: number | null = null,
) {
  const far =
    farDeg === null
      ? null
      : { stepDeg: 2, elevationsDeg: Array.from({ length: 180 }, () => farDeg) };
  const blockers = blockersOver(grid, roofs, { far });
  const eye = chartEyeOf(blockers, 0, roofs[0]?.corners ?? ROOF, { east: 0, north: 0 });
  if (eye === null) throw new Error('no eye');
  return sunChartOf({
    blockers,
    eye,
    place: SANGLI,
    timeZone: 'Asia/Kolkata',
    nowMs: Date.UTC(2026, 10, 26, 6),
  });
}

const chartOf = (heightM: number, farDeg: number | null) =>
  chartOver(wallSouth(heightM), [{ corners: ROOF, topM: 3 }], farDeg);
const dayOf = (chart: ReturnType<typeof chartOf>, key: string) =>
  chart.days.find((day) => day.key === key);

describe('the sun chart', () => {
  it('a tall wall to the south shades the winter noon', () => {
    const december = dayOf(chartOf(20, null), 'december');
    const noon = december?.shade.find((s) => s.from.hour <= 12 && s.to.hour >= 12);
    expect(noon).toBeDefined();
  });

  it('June’s sun crosses to the north of Sangli: the same wall never shades it', () => {
    expect(dayOf(chartOf(20, null), 'june')?.shade).toEqual([]);
  });

  it('with no wall and no hills, no day has shade', () => {
    expect(chartOf(0, null).days.every((day) => day.shade.length === 0)).toBe(true);
  });

  it('far hills 10° high shade each day’s sunrise and sunset', () => {
    const march = dayOf(chartOf(0, 10), 'march');
    expect(march?.shade.length).toBe(2);
    expect(march?.shade[0]?.from.hour).toBe(6);
    expect(march?.shade[1]?.to.hour).toBe(18);
  });

  it('marks the whole hours of the site’s clock, half an hour off UTC in India', () => {
    const june = dayOf(chartOf(0, null), 'june');
    const hours = june?.curve.filter((point) => point.onHour).length ?? 0;
    expect(hours).toBeGreaterThanOrEqual(12);
  });

  it('a roof drawn lower than the scan’s building looks from the roof as drawn, its own building cut out', () => {
    const heights = new Float32Array(SIDE * SIDE);
    for (let r = 0; r < SIDE; r += 1) {
      for (let c = 0; c < SIDE; c += 1) {
        const east = -40 + (c + 0.5) * STEP;
        const north = -40 + (r + 0.5) * STEP;
        if (Math.abs(east) < 4.5 && Math.abs(north) < 4.5) heights[r * SIDE + c] = 20;
      }
    }
    const grid = { west: -40, south: -40, stepM: STEP, cols: SIDE, rows: SIDE, heights };
    const corners = ROOF.map((p) => ({ east: p.east * 2, north: p.north * 2 }));
    const chart = chartOver(grid, [{ corners, topM: 14 }]);
    expect(chart.days.every((day) => day.shade.length === 0)).toBe(true);
  });
});

/**
 * A roof's shade on any day (the time strip's row 3 and its day line, board frame 3): the one
 * shade model, as clock words and as shares of the day line, sunrise 0 to sunset 1.
 */
describe('a roof’s shade on any day', () => {
  const KOLKATA = 'Asia/Kolkata';
  const shadeOn = (chart: ReturnType<typeof chartOf>, on: CalendarDay, place = SANGLI) =>
    sunDayShadeOf({ skyline: chart.skyline, place, timeZone: KOLKATA, on });
  const FEB_14 = { year: 2027, month: 2, day: 14 };

  it('no wall and no hills: no shade', () => {
    expect(shadeOn(chartOf(0, null), FEB_14)).toEqual([]);
  });

  /** A 30 m tower 4 m wide, from 5 m to 10 m due south of the roof: it hides the sun round noon only. */
  function towerSouth(): HeightGrid {
    const heights = new Float32Array(SIDE * SIDE);
    for (let r = 0; r < SIDE; r += 1) {
      const north = -40 + (r + 0.5) * STEP;
      for (let c = 0; c < SIDE; c += 1) {
        const east = -40 + (c + 0.5) * STEP;
        if (north > -10 && north < -5 && east > -2 && east < 2) heights[r * SIDE + c] = 30;
      }
    }
    return { west: -40, south: -40, stepM: STEP, cols: SIDE, rows: SIDE, heights };
  }

  it('a tower due south, on a date of the person’s own: one stretch round noon, inside the line', () => {
    const shade = shadeOn(chartOver(towerSouth(), [{ corners: ROOF, topM: 3 }]), FEB_14);
    expect(shade).toHaveLength(1);
    const [noon] = shade;
    // Sangli's sun is due south near 12:45 on India's clock.
    expect((noon?.from.hhmm ?? '') < '12:45').toBe(true);
    expect((noon?.to.hhmm ?? '') > '12:45').toBe(true);
    expect(noon?.fromShare).toBeGreaterThan(0.1);
    expect(noon?.toShare).toBeLessThan(0.9);
    expect(noon?.fromShare).toBeLessThan(noon?.toShare ?? 0);
  });

  it('far hills 10° high: shade at both ends, and the line is dim from its very start to its very end', () => {
    const shade = shadeOn(chartOf(0, 10), FEB_14);
    expect(shade).toHaveLength(2);
    expect(shade[0]?.fromShare).toBe(0);
    expect(shade[0]?.toShare).toBeGreaterThan(0);
    expect(shade[0]?.toShare).toBeLessThan(0.2);
    expect(shade[1]?.fromShare).toBeGreaterThan(0.8);
    expect(shade[1]?.toShare).toBe(1);
  });

  it('hills higher than the noon sun all round: shade all day, the whole line', () => {
    const shade = shadeOn(chartOf(0, 85), FEB_14);
    expect(shade.map((s) => [s.fromShare, s.toShare])).toEqual([[0, 1]]);
  });

  it('a day the sun stays down (Tromsø, 21 Dec): no line, so no shade', () => {
    const tromso = { latitude: 69.65, longitude: 18.96 };
    expect(
      sunDayShadeOf({
        skyline: chartOf(20, 10).skyline,
        place: tromso,
        timeZone: 'Europe/Oslo',
        on: { year: 2026, month: 12, day: 21 },
      }),
    ).toEqual([]);
  });

  it('the sun comes out at the day’s last sample: the line is bright at its end, not dim to sunset', () => {
    // Hills hide the whole sky but one notch, where the sun stands at the day's last sample.
    const start = siteMidnightMs(KOLKATA, FEB_14);
    const up = sunPathOf(SANGLI, start, start + 86_400_000, 5 * 60_000).filter(
      (point) => point.elevationDegrees > 0,
    );
    const last = up[up.length - 1];
    if (last === undefined) throw new Error('no sun');
    const stepDeg = 0.25;
    const at = Math.round(last.azimuthDegrees / stepDeg);
    const elevationsDeg = Array.from({ length: 360 / stepDeg }, (_, i) =>
      Math.abs(i - at) <= 1 ? 0 : 85,
    );
    const shade = sunDayShadeOf({
      skyline: { stepDeg, elevationsDeg },
      place: SANGLI,
      timeZone: KOLKATA,
      on: FEB_14,
    });
    expect(shade).toHaveLength(1);
    expect(shade[0]?.fromShare).toBe(0);
    expect(shade[0]?.toShare).toBeLessThan(1);
    expect(shade[0]?.toShare).toBeGreaterThan(0.95);
  });

  it('the midnight sun (Tromsø, 21 Jun), hills 10° high: shade while the sun is low, by the line’s own ends', () => {
    const tromso = { latitude: 69.65, longitude: 18.96 };
    const on = { year: 2026, month: 6, day: 21 };
    const shade = sunDayShadeOf({
      skyline: chartOf(0, 10).skyline,
      place: tromso,
      timeZone: 'Europe/Oslo',
      on,
    });
    // The sun stays up all day and dips under 10° round midnight: shade at both ends of the line.
    expect(shade.length).toBeGreaterThanOrEqual(2);
    expect(shade[0]?.fromShare).toBe(0);
    expect(shade[shade.length - 1]?.toShare).toBe(1);
    for (const stretch of shade) {
      expect(stretch.fromShare).toBeLessThan(stretch.toShare);
      expect(stretch.fromShare).toBeGreaterThanOrEqual(0);
      expect(stretch.toShare).toBeLessThanOrEqual(1);
    }
  });

  it('a sunset after midnight (Reykjavik, 21 Jun): the day’s shade is of its own line, sunrise to that sunset', () => {
    const reykjavik = { latitude: 64.15, longitude: -21.94 };
    const shade = sunDayShadeOf({
      skyline: chartOf(0, 5).skyline,
      place: reykjavik,
      timeZone: 'Atlantic/Reykjavik',
      on: { year: 2026, month: 6, day: 21 },
    });
    // Low hills hide the sun just after it rises (near 03:00) and before it sets, a little after
    // midnight: the evening's shade runs to the line's end, which the day before's sun has no part in.
    expect(shade).toHaveLength(2);
    expect(shade[0]?.fromShare).toBe(0);
    expect(shade[0]?.from.hour).toBeGreaterThanOrEqual(2);
    expect(shade[1]?.from.hour).toBeGreaterThanOrEqual(20);
    expect(shade[1]?.toShare).toBe(1);
  });

  it('the chart’s three days are this same shade: never a second copy', () => {
    const chart = chartOf(20, 10);
    for (const day of chart.days) {
      const clocks = shadeOn(chart, day.on).map(({ from, to }) => ({ from, to }));
      expect(day.shade.map(({ from, to }) => ({ from, to }))).toEqual(clocks);
      expect(clocks.length).toBeGreaterThan(0);
    }
  });
});

describe('the roof the shade and the chart are read for (H6, P1)', () => {
  const roofs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  it.each([
    ['no roof’s sheet opened yet: the first roof', null, 0],
    ['the roof whose sheet was opened last', 'c', 2],
    ['that roof deleted, or undone: the first roof again', 'gone', 0],
  ] as const)('%s', (_, opened, roof) => {
    expect(sunChartRoofOf(roofs, opened)).toBe(roof);
  });
});
