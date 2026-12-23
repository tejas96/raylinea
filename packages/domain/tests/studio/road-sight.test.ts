import { describe, expect, it } from 'vitest';
import { roadSees, roofEdgePoints, streetLevelAt } from '../../src/studio/road-sight';
import type { HeightGrid } from '../../src/studio/site-grid';
import type { SkylineGround } from '../../src/studio/site-skyline';

/**
 * A street of a metre a cell, 100 m each way: the house stands in the middle, 10 m high; whatever a
 * case builds stands on the flat ground round it.
 */
const SIZE = 100;
const HOUSE = [
  { east: -5, north: -5 },
  { east: 5, north: -5 },
  { east: 5, north: 5 },
  { east: -5, north: 5 },
];
const HOUSE_M = 10;
type Block = { west: number; east: number; south: number; north: number; m: number };

function groundWith(blocks: readonly Block[]): SkylineGround {
  const heights = new Float32Array(SIZE * SIZE);
  const all = [{ west: -5, east: 5, south: -5, north: 5, m: HOUSE_M }, ...blocks];
  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const east = col - SIZE / 2 + 0.5;
      const north = row - SIZE / 2 + 0.5;
      const on = all.filter(
        (b) => east > b.west && east < b.east && north > b.south && north < b.north,
      );
      heights[row * SIZE + col] = Math.max(0, ...on.map((b) => b.m));
    }
  }
  const grid: HeightGrid = {
    west: -SIZE / 2,
    south: -SIZE / 2,
    stepM: 1,
    cols: SIZE,
    rows: SIZE,
    heights,
  };
  return { layers: [grid], topM: 30 };
}

const EDGE = roofEdgePoints(HOUSE, HOUSE_M);
/** A photo on the street 25 m north of the house, its lens 2.5 m up. */
const NORTH_STREET = { east: 0, north: 25, height: 2.5 };

describe('the roof’s edge a photo is asked to see', () => {
  it('is a point a metre along every side, at the roof’s height', () => {
    expect(EDGE).toHaveLength(40);
    expect(EDGE.every((point) => point.up === HOUSE_M)).toBe(true);
  });
});

describe('a photo sees the house', () => {
  it('across an open street', () => {
    expect(roadSees(groundWith([]), NORTH_STREET, EDGE)).toBe(true);
  });

  it('over a low wall and a car', () => {
    const wall = { west: -20, east: 20, south: 8, north: 9, m: 2 };
    expect(roadSees(groundWith([wall]), NORTH_STREET, EDGE)).toBe(true);
  });

  it('not through a taller building that stands between', () => {
    const tall = { west: -20, east: 20, south: 10, north: 18, m: 18 };
    expect(roadSees(groundWith([tall]), NORTH_STREET, EDGE)).toBe(false);
  });

  it('past a building that hides only part of it', () => {
    const half = { west: -20, east: 0, south: 10, north: 18, m: 18 };
    expect(roadSees(groundWith([half]), NORTH_STREET, EDGE)).toBe(true);
  });

  it('whatever stands right at the lens: a kerb tree, a parked van', () => {
    const atLens = { west: -3, east: 3, south: 23, north: 24.4, m: 6 };
    expect(roadSees(groundWith([atLens]), NORTH_STREET, EDGE)).toBe(true);
  });

  it('when the scan reads the house wider than it is drawn, and its parapet higher', () => {
    const wider = { west: -5.8, east: 5.8, south: -5.8, north: 5.8, m: 11.2 };
    expect(roadSees(groundWith([wider]), NORTH_STREET, EDGE)).toBe(true);
  });

  // The near edge, toward the street: the third side of the outline, a point a metre.
  const NEAR = EDGE.slice(20, 30);

  it.each([
    [1, false],
    [2, true],
    [3, true],
  ] as const)('by a narrow end alone: %i m of edge in sight gives %s', (metres, sees) => {
    expect(roadSees(groundWith([]), NORTH_STREET, NEAR.slice(0, metres))).toBe(sees);
  });

  it('never by the far edge, which the house itself hides', () => {
    expect(roadSees(groundWith([]), NORTH_STREET, EDGE.slice(0, 10))).toBe(false);
  });

  it.each([
    ['no height map', null],
    ['a height map with no layer', { layers: [], topM: 0 }],
  ] as const)('is taken to, with %s: nothing can be told', (_name, ground) => {
    expect(roadSees(ground, NORTH_STREET, EDGE)).toBe(true);
  });

  it('is taken to, with no roof edge to ask about', () => {
    const tall = { west: -20, east: 20, south: 10, north: 18, m: 18 };
    expect(roadSees(groundWith([tall]), NORTH_STREET, [])).toBe(true);
  });
});

describe('the street under a photo', () => {
  it('is the road, not the van parked on it', () => {
    const van = { west: 0, east: 2, south: 24, north: 26, m: 2.2 };
    expect(streetLevelAt(groundWith([van]), NORTH_STREET)).toBe(0);
  });

  it('is the road’s own height where the road stands high', () => {
    const bank = { west: -50, east: 50, south: 15, north: 50, m: 1.4 };
    expect(streetLevelAt(groundWith([bank]), NORTH_STREET)).toBeCloseTo(1.4, 5);
  });

  it.each([
    ['no height map', null, NORTH_STREET],
    ['a photo off the map', groundWith([]), { east: 400, north: 0, height: 2.5 }],
  ] as const)('is the site’s ground with %s', (_name, ground, at) => {
    expect(streetLevelAt(ground, at)).toBe(0);
  });
});
