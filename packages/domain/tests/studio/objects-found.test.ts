import { describe, expect, it } from 'vitest';
import type { GroundPoint } from '../../src/studio/ground';
import { buildingAt, bumpAt, foundObjectsOf } from '../../src/studio/objects-found';
import type { FinderInput } from '../../src/studio/objects-found-reads';
import type { HeightGrid } from '../../src/studio/site-data';

/**
 * The finder (chunk 4) on a made-up height map: a house 10 m square and 6 m tall at the
 * pin with a tank on its roof, a 14 m tree east of it, a neighbour west of it, and a tree too far to shade.
 */
const box = (west: number, south: number, east: number, north: number): GroundPoint[] => [
  { east: west, north: south },
  { east, north: south },
  { east, north },
  { east: west, north },
];
const HOUSE = box(-5, -5, 5, 5);
const NEIGHBOUR = box(-22, -6, -12, 6);

/** A grid of `stepM` cells over a square, its heights set by `heightAt`. */
function gridOf(half: number, stepM: number, heightAt: (p: GroundPoint) => number): HeightGrid {
  const cols = Math.round((2 * half) / stepM);
  const heights = new Float32Array(cols * cols);
  for (let r = 0; r < cols; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      heights[r * cols + c] = heightAt({
        east: -half + (c + 0.5) * stepM,
        north: -half + (r + 0.5) * stepM,
      });
    }
  }
  return { west: -half, south: -half, stepM, cols, rows: cols, heights };
}
const inside = (p: GroundPoint, b: GroundPoint[]) =>
  p.east >= (b[0]?.east ?? 0) &&
  p.east <= (b[2]?.east ?? 0) &&
  p.north >= (b[0]?.north ?? 0) &&
  p.north <= (b[2]?.north ?? 0);
const near = (p: GroundPoint, e: number, n: number, r: number) =>
  Math.hypot(p.east - e, p.north - n) <= r;
const world =
  (withTree: boolean, treeM = 14, tankM = 1.5) =>
  (p: GroundPoint) => {
    if (near(p, 2, 2, 0.6)) return 6 + tankM; // a tank over the deck
    if (inside(p, HOUSE)) return 6;
    if (inside(p, NEIGHBOUR)) return 12;
    if (withTree && near(p, 12, 0, 2.5)) return treeM;
    if (near(p, 90, 90, 2.5)) return 14;
    return 0;
  };
const input = (withTree = true, treeM = 14, tankM = 1.5): FinderInput => ({
  areas: [
    {
      grid: gridOf(10, 0.25, world(withTree, treeM, tankM)),
      surround: gridOf(100, 1, world(withTree, treeM, tankM)),
    },
  ],
  buildings: [
    { outline: HOUSE, groundM: 0, heightM: 6, floorsAbove: null },
    { outline: NEIGHBOUR, groundM: 0, heightM: 12, floorsAbove: null },
  ],
  own: [HOUSE],
  roofs: [{ id: 'roof-1', corners: HOUSE, topM: 6 }],
  place: { latitude: 18.52, longitude: 73.86 },
  year: 2026,
});

describe('foundObjectsOf', () => {
  const found = foundObjectsOf(input());

  it('finds the tree that can shade the roof, at its size, and not the one too far away', () => {
    const trees = found.filter((thing) => thing.kind === 'tree' || thing.kind === 'palm');
    expect(trees).toHaveLength(1);
    expect(trees[0]?.at.east).toBeCloseTo(12, 0);
    expect(trees[0]?.height).toBeCloseTo(14, 0);
    expect(trees[0]?.width).toBeGreaterThanOrEqual(4);
  });

  it('finds the neighbour with its outline and height, never the house', () => {
    const blocks = found.filter((thing) => thing.kind === 'neighbour');
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.height).toBe(12);
    expect(blocks[0]?.outline).toHaveLength(4);
  });

  it('finds the tank on the roof, standing on its deck, on that roof', () => {
    const tank = found.find((thing) => thing.roof === 'roof-1');
    expect(tank?.kind).toBe('water_tank');
    expect(tank?.footM).toBe(6);
    expect(tank?.height).toBeCloseTo(1.5, 1);
  });

  it('gives each thing one key, the same on another read of the same data', () => {
    expect(new Set(found.map((thing) => thing.key)).size).toBe(found.length);
    expect(foundObjectsOf(input()).map((thing) => thing.key)).toEqual(
      found.map((thing) => thing.key),
    );
  });

  it('finds nothing with no height data or no roof', () => {
    expect(foundObjectsOf({ ...input(), areas: [] })).toEqual([]);
    expect(foundObjectsOf({ ...input(), roofs: [] })).toEqual([]);
  });

  it('a site with no tree finds none', () => {
    expect(foundObjectsOf(input(false)).filter((thing) => thing.kind === 'tree')).toEqual([]);
  });

  it('a tree too low for its shadow to reach the roof on any of the checked hours is not offered', () => {
    const low = foundObjectsOf(input(true, 8)).filter((thing) => thing.kind === 'tree');
    expect(low).toEqual([]);
  });
});

describe('bumpAt', () => {
  it('a tap on the tank names it and gives its true size from the scan', () => {
    const bump = bumpAt(input(), { east: 2, north: 2.2 });
    expect(bump?.kind).toBe('water_tank');
    expect(bump?.roof).toBe('roof-1');
    expect(bump?.height).toBeCloseTo(1.5);
    expect(bump?.width).toBeGreaterThanOrEqual(1);
    expect(bump?.width).toBeLessThan(1.6);
  });

  it.each([
    [1.5, 'water_tank'],
    [2.1, 'water_tank_rcc'],
    [3, 'water_tank_stand'],
  ] as const)('a tank %s m over the deck is named by its height: %s', (tankM, kind) => {
    expect(bumpAt(input(true, 14, tankM), { east: 2, north: 2.2 })?.kind).toBe(kind);
    const tanks = foundObjectsOf(input(true, 14, tankM)).filter((t) => t.kind.startsWith('water'));
    expect(tanks.map((t) => t.kind)).toEqual([kind]);
  });

  it.each([
    [2.1, true],
    [2.4, true],
    [3, false],
  ])('a tank %s m tall is sure: %s — taller, it may be a headroom: check it', (tankM, sure) => {
    expect(bumpAt(input(true, 14, tankM), { east: 2, north: 2.2 })?.sure).toBe(sure);
  });

  it('a tap a cell off the tank still finds it', () => {
    expect(bumpAt(input(), { east: 2.8, north: 2 })?.kind).toBe('water_tank');
  });

  it.each([
    ['on the flat deck', { east: -3, north: -3 }],
    ['off every roof', { east: 8, north: 8 }],
  ])('a tap %s names nothing', (_where, point) => {
    expect(bumpAt(input(), point)).toBeNull();
  });

  it('a raised part drawn as a roof over its roof is that roof’s: not offered, and a tap names nothing', () => {
    const room = { id: 'room', corners: box(1.2, 1.2, 2.8, 2.8), topM: 7.5 };
    const drawn = { ...input(), roofs: [...input().roofs, room] };
    expect(foundObjectsOf(drawn).some((thing) => thing.roof === 'roof-1')).toBe(false);
    expect(bumpAt(drawn, { east: 2, north: 2 })).toBeNull();
  });

  it('a tank standing on a stair room is the room’s: offered, though the roof under the room holds it', () => {
    // A stair room drawn over the tank's corner of the roof, 2.5 m up, with a 1 m tank on it.
    const room = { id: 'room', corners: box(0.5, 0.5, 4.5, 4.5), topM: 8.5 };
    const onRoom = (p: GroundPoint) =>
      near(p, 2.5, 2.5, 0.6) ? 10 : inside(p, room.corners) ? 8.5 : world(false)(p);
    const drawn = {
      ...input(false),
      areas: [{ grid: gridOf(10, 0.25, onRoom), surround: gridOf(100, 1, onRoom) }],
      roofs: [...input(false).roofs, room],
    };
    expect(foundObjectsOf(drawn).some((thing) => thing.roof === 'room')).toBe(true);
  });

  it('with no height data a tap names nothing', () => {
    expect(bumpAt({ ...input(), areas: [] }, { east: 2, north: 2 })).toBeNull();
  });
});

describe('buildingAt', () => {
  /** A sight from the south-east, coming down 1 m in plan for every 1 m it falls. */
  const slant = (east: number, north: number) => (up: number) => ({
    east: east + up,
    north: north - up,
  });

  it('a tap on the neighbour takes its outline and height from the scan', () => {
    const block = buildingAt(input(), () => ({ east: -17, north: 0 }));
    expect(block?.kind).toBe('neighbour');
    expect(block?.height).toBe(12);
    expect(block?.outline).toHaveLength(4);
    expect(block?.footM).toBe(0);
  });

  it('a slanted sight meets the building where it crosses its top, not the ground behind it', () => {
    // At 12 m up the sight is over the neighbour; on the ground it lands east of it, past its wall.
    expect(buildingAt(input(), slant(-29, 12))?.kind).toBe('neighbour');
  });

  it.each([
    ['on the house itself', { east: 0, north: 0 }],
    ['between buildings', { east: -9, north: 0 }],
  ])('a tap %s takes no building', (_where, point) => {
    expect(buildingAt(input(), () => point)).toBeNull();
  });
});
