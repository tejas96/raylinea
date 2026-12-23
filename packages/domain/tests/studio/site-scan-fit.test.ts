import { describe, expect, it } from 'vitest';
import type { SiteBuilding } from '../../src/studio/site-data';
import { scanFitsOf } from '../../src/studio/site-scan-fit';
import { SANGLI_LINE_UP, SANGLI_OUTLINES, SANGLI_ROOFS } from './sangli-scan-fixture';
import { gridOf } from './site-support';

/**
 * The scan's fit tells the truth: a roof that lies on its building where it
 * stands is never "beyond reach"; that is said only when it lies under half on any scan building
 * and the cover still grows at the 5 m edge.
 */
const buildings: SiteBuilding[] = SANGLI_OUTLINES.map((outline) => ({
  outline: [...outline],
  groundM: 0,
  heightM: null,
  floorsAbove: null,
}));
const grid = gridOf(120, 0.5, () => 0);
const grids = { areas: [{ grid, surround: grid }], buildings };

const fitOf = (roof: (typeof SANGLI_ROOFS)[number]) => {
  const drawn = [{ ground: [roof], members: [roof] }];
  const [fit] = scanFitsOf({
    buildings: drawn,
    outlines: SANGLI_OUTLINES,
    grids,
    lineUp: SANGLI_LINE_UP,
  });
  return fit;
};

describe('beyond reach, on the Sangli test case', () => {
  it.each([
    ['roof 1, 83 % on the big outline', SANGLI_ROOFS[0]],
    ['roof 2, 96 % on it', SANGLI_ROOFS[1]],
  ])('%s is not beyond reach', (_why, roof) => {
    expect(fitOf(roof)?.beyondReach).toBe(false);
  });
});

describe('how much of a building lies on the scan at its fit (B2: a sure fit needs 90 %)', () => {
  const block = (west: number, south: number, east: number, north: number) => [
    { east: west, north: south },
    { east, north: south },
    { east, north },
    { east: west, north },
  ];
  const outline = block(3, 2, 13, 10);
  const ground = { areas: [{ grid, surround: grid }], buildings: [] };
  const coverOf = (corners: ReturnType<typeof block>) => {
    const roof = { id: 'a', corners };
    const [fit] = scanFitsOf({
      buildings: [{ ground: [roof], members: [roof] }],
      outlines: [outline],
      grids: ground,
      lineUp: { east: 0, north: 0, lift: 0 },
    });
    return fit;
  };
  it.each([
    ['traced 3 m and 2 m off a block of its own size: all of it at the fit', block(0, 0, 10, 8), 1],
    ['twice as long as the block: half of it at best', block(-7, 2, 13, 10), 0.5],
  ])('%s', (_why, corners, share) => {
    expect(coverOf(corners)?.cover).toBeCloseTo(share, 1);
  });

  it('no scan building at all: no cover', () => {
    const roof = { id: 'a', corners: block(0, 0, 10, 8) };
    const [fit] = scanFitsOf({
      buildings: [{ ground: [roof], members: [roof] }],
      outlines: [],
      grids: ground,
      lineUp: { east: 0, north: 0, lift: 0 },
    });
    expect(fit?.cover).toBe(0);
  });
});
