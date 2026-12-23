import { describe, expect, it } from 'vitest';
import { shadowBoxOf, shadowBoxSeen, shadowDepthOf } from '../../src/studio/site-shadow-box';
import { SUN_REACH_M } from '../../src/studio/site-skyline';

/**
 * Where the sun's shadows fall (S2.5, H14): over the whole scan where there is one,
 * so a tall neighbour 80 m away shades the house as the chart says; round the roofs where there is
 * none, as tight as their tallest shadow needs.
 */
const ROOFS = { west: -5, east: 5, south: -4, north: 4, tallestM: 9 };
const SCAN = { west: -100, east: 100, south: -90, north: 110 };

describe('the shadows’ box', () => {
  it.each([
    ['a scan: its whole square, round its middle', ROOFS, SCAN, { east: 0, north: 10, halfM: 100 }],
    [
      'a scan lined up east: the box goes with it',
      ROOFS,
      { ...SCAN, west: -97, east: 103 },
      { east: 3, north: 10, halfM: 100 },
    ],
    [
      'no scan: the roofs, their tallest and room round',
      ROOFS,
      null,
      { east: 0, north: 0, halfM: 6.4 + 9 + 4 },
    ],
    [
      'no scan, a small low roof: never under 12 m',
      { ...ROOFS, west: -1, east: 1, south: -1, north: 1, tallestM: 2 },
      null,
      { east: 0, north: 0, halfM: 12 },
    ],
    [
      'no scan, a wide tall block: never over 60 m',
      { ...ROOFS, west: -60, east: 60, tallestM: 40 },
      null,
      { east: 0, north: 0, halfM: 60 },
    ],
    ['nothing yet: round the pin', null, null, { east: 0, north: 0, halfM: 60 }],
  ] as const)('%s', (_, roofs, scan, box) => {
    const shown = shadowBoxOf(roofs, scan);
    expect(shown.east).toBeCloseTo(box.east, 5);
    expect(shown.north).toBeCloseTo(box.north, 5);
    expect(shown.halfM).toBeCloseTo(box.halfM, 1);
  });

  it('a tall neighbour 80 m from the house stands inside the box (Q-S28)', () => {
    const box = shadowBoxOf(ROOFS, SCAN);
    expect(80).toBeLessThan(box.east + box.halfM);
  });
});

/**
 * Sharp shadows on what the person looks at (C7): the shadow map covers the part of its box the
 * view shows — tight on one roof, the whole scan from far — and its depth comes from that box, so
 * no corner of a wide site falls before the light's near plane.
 */
describe('the shadows’ box as the view shows it (C7)', () => {
  const SCAN_ROOM = { east: 4, north: -8, halfM: 106 };

  it('with no ground in view, the whole box', () => {
    expect(shadowBoxSeen(SCAN_ROOM, null)).toEqual(SCAN_ROOM);
  });

  it('close on one roof the box is tight round it: far sharper than the whole scan', () => {
    const near = shadowBoxSeen(SCAN_ROOM, { east: 20, north: -3, radiusM: 14 });
    expect(near.halfM).toBeLessThan(30);
    expect(near.halfM).toBeGreaterThanOrEqual(14 * 1.25);
    expect(Math.abs(near.east - 20)).toBeLessThanOrEqual(near.halfM / 8);
    expect(Math.abs(near.north + 3)).toBeLessThanOrEqual(near.halfM / 8);
  });

  it.each([
    ['from far, the whole scan', 400, 106],
    ['never tighter than a house needs', 1, 12],
  ])('%s', (_, radiusM, halfM) => {
    expect(shadowBoxSeen(SCAN_ROOM, { east: 4, north: -8, radiusM }).halfM).toBeCloseTo(halfM, 5);
  });

  it('it stays inside the whole box: a view at the scan’s edge is covered up to that edge', () => {
    const edge = shadowBoxSeen(SCAN_ROOM, { east: 108, north: 96, radiusM: 20 });
    expect(edge.east + edge.halfM).toBeLessThanOrEqual(SCAN_ROOM.east + SCAN_ROOM.halfM + 1e-6);
    expect(edge.north + edge.halfM).toBeLessThanOrEqual(SCAN_ROOM.north + SCAN_ROOM.halfM + 1e-6);
  });

  it('a small move of the view keeps the same box: the shadows do not swim', () => {
    const a = shadowBoxSeen(SCAN_ROOM, { east: 20, north: -3, radiusM: 14 });
    const b = shadowBoxSeen(SCAN_ROOM, { east: 20.4, north: -3.3, radiusM: 14.4 });
    expect(b).toEqual(a);
  });

  it('what the view shows of the whole box always lies inside the fitted one, wherever it is snapped to', () => {
    const roomWest = SCAN_ROOM.east - SCAN_ROOM.halfM;
    const roomEast = SCAN_ROOM.east + SCAN_ROOM.halfM;
    for (let east = -60; east <= 60; east += 7.3) {
      for (const radiusM of [8, 14, 22, 37, 61]) {
        const box = shadowBoxSeen(SCAN_ROOM, { east, north: 11, radiusM });
        // Past the whole box there is nothing to shade: only the view's part inside it counts.
        expect(Math.max(roomWest, east - radiusM)).toBeGreaterThanOrEqual(box.east - box.halfM);
        expect(Math.min(roomEast, east + radiusM)).toBeLessThanOrEqual(box.east + box.halfM);
      }
    }
  });
});

describe('how deep the sun’s shadow map reaches (C7, R7)', () => {
  it.each([
    ['a house', 12],
    ['the test site’s scan', 106],
    ['a wide site, two groups of roofs far apart', 320],
  ])(
    '%s: no corner of the box, on the ground or 60 m up, is cut by the near or far plane at any sun',
    (_, halfM) => {
      const { distanceM, nearM, farM } = shadowDepthOf(halfM);
      const corner = halfM * Math.SQRT2;
      for (let up = 0; up <= 90; up += 5) {
        const rad = (up * Math.PI) / 180;
        for (const high of [0, 60]) {
          // A point toward the sun is nearer the light; one away from it is farther.
          const toward = distanceM - (corner * Math.cos(rad) + high * Math.sin(rad));
          const away = distanceM + corner * Math.cos(rad) - high * Math.sin(rad);
          expect(toward).toBeGreaterThan(nearM);
          expect(away).toBeLessThan(farM);
        }
      }
    },
  );

  it('a neighbour as far toward the sun as the shade model looks still casts into the box', () => {
    const halfM = 12;
    const { distanceM, nearM } = shadowDepthOf(halfM);
    expect(distanceM - (halfM * Math.SQRT2 + SUN_REACH_M)).toBeGreaterThan(nearM);
  });
});
