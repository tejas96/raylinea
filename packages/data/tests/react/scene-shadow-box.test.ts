import type { RoofScene } from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { sceneShadowBoxOf, sceneShadowMapOf } from '../../src/react/scene-shadow-box';

/**
 * The shadows' box from what the 3D draws (S2.5): the roofs as scaled on the picture,
 * and the sharp scan where the map is lined up.
 */
const prism = (west: number, east: number, topM: number) =>
  ({
    outer: [
      { east: west, north: -2 },
      { east, north: -2 },
      { east, north: 2 },
      { east: west, north: 2 },
    ],
    topM,
  }) as unknown as RoofScene['prisms'][number];
const scene = { prisms: [prism(-4, 4, 6), prism(4, 8, 9)] } as unknown as RoofScene;
/** The scan's ground where it shows: LiDAR's, or the 3D view's in the real street, lined up. */
const SCAN = { west: -58, east: 62, south: -61, north: 59 };

describe('the shadows’ box of the scene', () => {
  it('a scan shown, with or without the sun’s bar: its square', () => {
    expect(sceneShadowBoxOf(scene, 1, SCAN)).toEqual({
      east: 2,
      north: -1,
      halfM: 60,
    });
  });

  it('no scan: the roofs as scaled, with their tallest', () => {
    const box = sceneShadowBoxOf(scene, 2, null);
    expect(box.east).toBeCloseTo(4, 5);
    expect(box.halfM).toBeCloseTo(Math.hypot(24, 8) / 2 + 9 + 4, 5);
  });
});

/**
 * The shadow map the light takes (C7): the part of its box the view shows, with its depth, and the
 * same object while that box stays — the light is set again only when the box moves.
 */
describe('the shadow map as the view shows it (C7)', () => {
  const ROOM = { east: 4, north: -8, halfM: 106 };
  const close = { east: 20, north: -3, radiusM: 14 };

  it('with no ground in view it is the whole box, with the depth that box needs', () => {
    const map = sceneShadowMapOf(ROOM, null, null);
    expect(map.box).toEqual(ROOM);
    expect(map.distanceM - map.nearM).toBeGreaterThan(ROOM.halfM * Math.SQRT2);
    expect(map.farM).toBeGreaterThan(map.distanceM + ROOM.halfM * Math.SQRT2);
  });

  it('close on a roof it is tight round the view, and its depth is that box’s own', () => {
    const whole = sceneShadowMapOf(ROOM, null, null);
    const map = sceneShadowMapOf(ROOM, close, whole);
    expect(map.box.halfM).toBeLessThan(30);
    expect(map.farM).toBeLessThan(whole.farM);
  });

  it.each([
    [
      'a small move of the view: the same object, so the light is left as it is',
      { east: 20.4, north: -3.3, radiusM: 14.4 },
      true,
    ],
    ['a move across the scan: a new one', { east: 60, north: 40, radiusM: 14 }, false],
    ['a zoom out to the whole scan: a new one', { east: 20, north: -3, radiusM: 400 }, false],
  ])('%s', (_, seen, same) => {
    const before = sceneShadowMapOf(ROOM, close, null);
    expect(sceneShadowMapOf(ROOM, seen, before) === before).toBe(same);
  });
});
