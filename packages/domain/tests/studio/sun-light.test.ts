import { describe, expect, it } from 'vitest';
import { sceneLightOf, sceneSkyOf } from '../../src/studio/sun-light';

/**
 * The sky and the light by the sun's height (S2.3, R13, R17, H9): warm and long when
 * low, white and short when high, a dusk after sunset — and never a black scene.
 */
describe('the sky by the sun’s height', () => {
  it.each([
    ['high: the day’s sky', 40, { from: 'dawn', to: 'day', share: 1 }],
    ['at 11°: half way from dawn to day', 11, { from: 'dawn', to: 'day', share: 0.5 }],
    [
      'on the horizon, as sunrise counts it: dawn’s warm sky',
      -0.83,
      { from: 'dawn', to: 'day', share: 0 },
    ],
    ['just set: dusk', -0.84, { from: 'dusk', to: 'night', share: 0.07 }],
    ['6° under: half way to night', -6, { from: 'dusk', to: 'night', share: 0.5 }],
    ['deep under: night', -30, { from: 'dusk', to: 'night', share: 1 }],
  ] as const)('%s', (_, elevation, sky) => {
    const shown = sceneSkyOf(elevation);
    expect([shown.from, shown.to]).toEqual([sky.from, sky.to]);
    expect(shown.share).toBeCloseTo(sky.share, 2);
  });
});

describe('a sky that stays is the same sky (B2)', () => {
  it.each([
    ['the full day’s sky', 40, 60],
    ['deep night', -20, -40],
  ])('%s: one object, so a play has nothing to draw again', (_, one, other) => {
    expect(sceneSkyOf(one)).toBe(sceneSkyOf(other));
  });

  it('a sky on its way from dawn to day changes with the sun', () => {
    expect(sceneSkyOf(5)).not.toEqual(sceneSkyOf(10));
  });
});

describe('the light by the sun’s height', () => {
  it.each([
    ['high: full sun, no warmth', 60, { sun: 1, warmth: 0, up: true }],
    ['25° up: the sun is full and white', 25, { sun: 1, warmth: 0, up: true }],
    ['5° up: warm, weaker, shadows long', 5, { sun: 0.57, warmth: 0.8, up: true }],
    [
      'on the horizon, as sunset counts it: the low sun’s light',
      -0.83,
      { sun: 0.46, warmth: 1, up: true },
    ],
    ['set: a warm glow', -0.84, { sun: 0.14, warmth: 1, up: false }],
  ] as const)('%s', (_, elevation, light) => {
    const lit = sceneLightOf(elevation);
    expect(lit.sun).toBeCloseTo(light.sun, 2);
    expect(lit.warmth).toBeCloseTo(light.warmth, 2);
    expect(lit.up).toBe(light.up);
  });

  // The shade a shadow lays (B4): full with the sun well up, fading to nothing as the sun comes
  // down to the horizon, so the end of the day line has no jump and no endless shadow.
  it.each([
    ['high', 40, 1],
    ['8° up: full', 8, 1],
    ['4° up: half', 4, 0.5],
    ['level with the ground', 0, 0],
    ['on the horizon, as sunset counts it', -0.83, 0],
    ['set', -5, 0],
  ] as const)('the shade a shadow lays, %s', (_, elevation, shade) => {
    const lit = sceneLightOf(elevation);
    expect(lit.shade).toBeCloseTo(shade, 2);
    // Up by the one horizon, with or without a shadow: the light's colour is the day's.
    expect(lit.up).toBe(elevation > -0.833);
  });

  it('never black: from deep night to noon the sky’s light keeps its floor', () => {
    for (let elevation = -30; elevation <= 90; elevation += 0.5) {
      expect(sceneLightOf(elevation).sky).toBeGreaterThanOrEqual(0.7);
    }
  });
});
