import { describe, expect, it } from 'vitest';
import { type HeightGrid, heightAt } from '../../src/studio/site-grid';
import { skyLightOf } from '../../src/studio/site-sky-light';
import { SUN_REACH_M, skylineAt, skylineAtBearing } from '../../src/studio/site-skyline';
import {
  chartEyeOf,
  roofEyeAt,
  SUN_EYE_M,
  sunBlockersOf,
} from '../../src/studio/site-sun-blockers';
import { sunChartOf } from '../../src/studio/site-sun-chart';
import { roofSunlightOf, sunShareOf, yearSunSamples } from '../../src/studio/site-sunlight';
import { blockersOver, boxOf, flatRoofPrism, gridOf, inBox } from './site-support';

/**
 * The one shade model (roof step S1): the chart and Sunlight read one model from one
 * eye over the roof as drawn — the scan cut out under the drawn roofs, the drawn roofs at their own
 * height, one reach — so they agree, and a drawn roof shades its neighbours.
 */

const SANGLI = { latitude: 16.85, longitude: 74.58 };
const samples = yearSunSamples(SANGLI, 2026);
const SKY = 0.2;
const square = boxOf(-4, -4, 4, 4);
const mean = (shares: readonly number[]) => shares.reduce((a, b) => a + b, 0) / shares.length;
const sharesOf = (cells: readonly { share: number }[]) => cells.map((cell) => cell.share);

const chartFrom = (blockers: ReturnType<typeof blockersOver>, roof: number, corners = square) => {
  const eye = chartEyeOf(blockers, roof, corners, { east: 0.5, north: 0.5 });
  if (eye === null) throw new Error('no eye');
  return sunChartOf({
    blockers,
    eye,
    place: SANGLI,
    timeZone: 'Asia/Kolkata',
    nowMs: Date.UTC(2026, 10, 26, 6),
  });
};
const dayOf = (chart: ReturnType<typeof chartFrom>, key: string) =>
  chart.days.find((day) => day.key === key);

describe('one shade model for the chart and Sunlight', () => {
  /** A wall 10 m high from 6 m to 9 m south of the roof, a 3 m deck under it. */
  const wall = (p: { east: number; north: number }) => (inBox(-20, -9, 20, -6)(p) ? 10 : 0);

  it('H1: the chart and the Sunlight share read the same eye and the same skyline, so they agree', () => {
    const blockers = blockersOver(gridOf(80, 0.5, wall), [{ corners: square, topM: 3 }]);
    const chart = chartFrom(blockers, 0);
    const cell = roofSunlightOf(blockers, 0, square, samples).cells.find(
      (one) => one.east === 0.5 && one.north === 0.5,
    );
    expect(cell?.share).toBeCloseTo(sunShareOf(chart.skyline, samples, SKY), 9);
    expect(roofEyeAt(blockers, 0, { east: 0.5, north: 0.5 })?.height).toBeCloseTo(3 + SUN_EYE_M, 9);
    // The wall shades December's noon on the chart, and the share is cut by it.
    expect(dayOf(chart, 'december')?.shade.length).toBeGreaterThan(0);
    expect(cell?.share ?? 1).toBeLessThan(0.97);
  });

  it('H2: a roof raised 3 m over the same scan gains sun, in the share and on the chart', () => {
    const grid = gridOf(80, 0.5, (p) => (inBox(-4, -4, 4, 4)(p) ? 3 : wall(p)));
    const low = blockersOver(grid, [{ corners: square, topM: 3 }]);
    const high = blockersOver(grid, [{ corners: square, topM: 6 }]);
    const lowShare = mean(sharesOf(roofSunlightOf(low, 0, square, samples).cells));
    const highShare = mean(sharesOf(roofSunlightOf(high, 0, square, samples).cells));
    expect(highShare).toBeGreaterThan(lowShare + 0.01);
    const southern = (chart: ReturnType<typeof chartFrom>) => skylineAtBearing(chart.skyline, 180);
    expect(southern(chartFrom(high, 0))).toBeLessThan(southern(chartFrom(low, 0)));
  });

  it('H3: a roof drawn 1 m past the scan’s building is read at the roof’s height there — no dark band', () => {
    const grid = gridOf(80, 0.5, (p) => (inBox(-4, -4, 4, 4)(p) ? 6 : 0));
    const wider = boxOf(-5, -5, 5, 5);
    const cells = roofSunlightOf(
      blockersOver(grid, [{ corners: wider, topM: 6 }]),
      0,
      wider,
      samples,
    ).cells;
    const edge = cells.filter((cell) => Math.abs(cell.east) > 4 || Math.abs(cell.north) > 4);
    const inner = cells.filter((cell) => Math.abs(cell.east) < 4 && Math.abs(cell.north) < 4);
    expect(edge.length).toBeGreaterThan(0);
    expect(Math.min(...sharesOf(edge))).toBeGreaterThan(0.97);
    expect(Math.abs(mean(sharesOf(edge)) - mean(sharesOf(inner)))).toBeLessThan(0.02);
  });

  it('H4: a tall drawn roof south of a low one cuts its sun, in the share and on the chart', () => {
    const flat = gridOf(80, 0.5, () => 0);
    const tower = boxOf(-4, -12, 4, -6);
    const alone = blockersOver(flat, [{ corners: square, topM: 3 }]);
    const shaded = blockersOver(flat, [
      { corners: square, topM: 3 },
      { corners: tower, topM: 15 },
    ]);
    const shareOf = (blockers: typeof alone) =>
      mean(sharesOf(roofSunlightOf(blockers, 0, square, samples).cells));
    expect(shareOf(shaded)).toBeLessThan(shareOf(alone) - 0.05);
    expect(dayOf(chartFrom(alone, 0), 'december')?.shade).toEqual([]);
    expect(dayOf(chartFrom(shaded, 0), 'december')?.shade.length).toBeGreaterThan(0);
  });

  it('H5: one reach for both — a tower 100 m east shades the share and the chart; one past the reach does not', () => {
    const sharp = gridOf(40, 0.25, () => 0);
    const towerAt = (eastM: number): HeightGrid =>
      gridOf(2 * (eastM + 20), 1, (p) => (inBox(eastM - 10, -10, eastM + 10, 10)(p) ? 40 : 0));
    const roof = [{ corners: square, topM: 3 }];
    const near = blockersOver(sharp, roof, { surround: towerAt(100) });
    const beyond = blockersOver(sharp, roof, { surround: towerAt(SUN_REACH_M + 20) });
    const open = blockersOver(sharp, roof, { surround: gridOf(240, 1, () => 0) });
    const shareOf = (blockers: typeof open) =>
      mean(sharesOf(roofSunlightOf(blockers, 0, square, samples).cells));
    expect(shareOf(near)).toBeLessThan(shareOf(open) - 0.005);
    expect(shareOf(beyond)).toBeCloseTo(shareOf(open), 9);
    // The tower stands 17° over the eastern horizon: March's sunrise is in its shade on the chart.
    const march = dayOf(chartFrom(near, 0), 'march');
    expect(march?.shade[0]?.from.hour).toBe(6);
    expect(dayOf(chartFrom(open, 0), 'march')?.shade).toEqual([]);
  });

  it('C2: lined up, the model stands where the map was moved and lifted', () => {
    const grid = gridOf(80, 0.5, (p) => (inBox(10, -10, 11, 10)(p) ? 6 : 0));
    const blockers = sunBlockersOf({
      areas: [{ grid, surround: grid }],
      lineUp: { east: 5, north: 0, lift: 2 },
      cuts: [],
      drawn: { prisms: [], faces: [] },
      far: null,
      sky: { share: SKY, tier: 'assumed' },
    });
    const skyline = skylineAt(blockers, { east: 0, north: 0, height: 3 });
    expect(skylineAtBearing(skyline, 90)).toBeCloseTo((Math.atan(5 / 15) * 180) / Math.PI, 0);
  });
});

describe('the sky’s light (H12)', () => {
  it.each([
    ['PVGIS gave none: 20 %, assumed', undefined, { share: 0.2, tier: 'assumed' }],
    ['PVGIS’s share at Sangli', 0.295, { share: 0.295, tier: 'derived' }],
    ['a share of nothing is still PVGIS’s', 0, { share: 0, tier: 'derived' }],
  ] as const)('%s', (_, share, light) => {
    expect(skyLightOf(share)).toEqual(light);
  });
});

describe('a parapet on a slope', () => {
  it('rises along its strip with the face, never in a step at its middle', () => {
    // A 10 m strip along a rake: its top 1 m at the low end, its two far corners 5 m higher.
    const strip = boxOf(0, 0, 10, 0.2);
    const parapet = {
      roof: 0,
      part: 'parapet' as const,
      outer: strip,
      holes: [],
      footM: 0,
      topM: 1,
      top: 'plain' as const,
      rise: [0, 5, 5, 0],
    };
    const grid = gridOf(40, 0.25, () => 0);
    const blockers = sunBlockersOf({
      areas: [{ grid, surround: grid }],
      lineUp: { east: 0, north: 0, lift: 0 },
      cuts: [],
      drawn: { prisms: [parapet], faces: [] },
      far: null,
      sky: { share: SKY, tier: 'assumed' },
    });
    const layer = blockers.layers[0];
    if (layer === undefined) throw new Error('no layer');
    expect(heightAt(layer, { east: 2.625, north: 0.125 })).toBeCloseTo(1 + 1.3125, 1);
    expect(heightAt(layer, { east: 7.625, north: 0.125 })).toBeCloseTo(1 + 3.8125, 1);
  });
});

describe('the map the model reads', () => {
  it('Google’s sharpest map is read about a quarter metre a cell, the highest of each, so a thin wall stays', () => {
    const grid = gridOf(40, 0.1, (p) => (p.east > 5 && p.east < 5.1 ? 3 : 0));
    const layer = blockersOver(grid).layers[0];
    if (layer === undefined) throw new Error('no layer');
    expect(layer.stepM).toBeCloseTo(0.3, 9);
    expect(Math.max(...layer.heights)).toBe(3);
  });
});

describe('a thing that lets some sun through', () => {
  /** H1's wall as a thing's shade shape: 10 m high, 6 m to 9 m south of a 3 m deck. */
  const shapeSouth = (opacity: number | null) => ({
    roof: -1,
    part: 'body' as const,
    outer: boxOf(-20, -9, 20, -6),
    holes: [],
    footM: 0,
    topM: 10,
    top: 'plain' as const,
    ...(opacity === null ? {} : { opacity }),
  });
  /** The direct share a spot on the deck keeps: the sky's light left out, so only the sun counts. */
  const directWith = (opacity: number | null | 'none') => {
    const roof = flatRoofPrism(0, square, 3);
    const blockers = sunBlockersOf({
      areas: [{ grid: gridOf(80, 0.5, () => 0), surround: gridOf(80, 0.5, () => 0) }],
      lineUp: { east: 0, north: 0, lift: 0 },
      cuts: [{ outline: square, topM: 3 }],
      drawn: { prisms: opacity === 'none' ? [roof] : [roof, shapeSouth(opacity)], faces: [] },
      far: null,
      sky: { share: 0, tier: 'assumed' },
    });
    const eye = roofEyeAt(blockers, 0, { east: 0.5, north: 0.5 });
    if (eye === null) throw new Error('no eye');
    return sunShareOf(skylineAt(blockers, eye), samples, 0);
  };

  it('a 0.75 crown passes 25 % of the sun a solid one stops', () => {
    const open = directWith('none');
    const solid = directWith(null);
    const crown = directWith(0.75);
    expect(solid).toBeLessThan(open);
    expect(crown - solid).toBeCloseTo(0.25 * (open - solid), 6);
  });

  it.each([
    ['a shape that stops it all', 1, 0],
    ['a fence that stops a third', 1 / 3, 2 / 3],
  ])('%s lets through what it does not stop', (_shape, opacity, passes) => {
    const open = directWith('none');
    const solid = directWith(null);
    expect(directWith(opacity) - solid).toBeCloseTo(passes * (open - solid), 6);
  });
});
