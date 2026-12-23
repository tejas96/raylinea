import { describe, expect, it } from 'vitest';
import { gridToWire } from '../../src/studio/site-grid';
import {
  ownBuildingsOf,
  roofDataReadsOf,
  roofGroundsOf,
  siteGridsOf,
} from '../../src/studio/site-roof-reads';
import { boxOf, gridOf, inBox } from './site-support';

/**
 * Each drawn roof read on the site data in the studio's Web Worker: the
 * grid that holds it, its building's ground, and the person's line-up moving the map, never the
 * roof.
 */

const HOUSE = boxOf(-6, -5, 6, 5);
/** A house on a hill: its ground 2 m above the datum, its deck 9.1 m above its ground. */
const grid = gridOf(60, 0.5, (p) => (inBox(-6, -5, 6, 5)(p) ? 11.1 : 2));
const site = siteGridsOf(
  [{ grid: gridToWire(grid), surround: gridToWire(grid) }],
  [{ outline: HOUSE, groundM: 2, heightM: null, floorsAbove: null }],
);
const roof = (id: string, corners = HOUSE) => ({ id, corners });

describe('each roof read on the site data', () => {
  it('a roof on its building stands its deck above that building’s ground', () => {
    expect(roofDataReadsOf([roof('a')], site).a).toMatchObject({ kind: 'roof', heightM: 9.1 });
  });

  it('a lift of the map raises the roof; a move drags the map under it', () => {
    expect(roofDataReadsOf([roof('a')], site, { east: 0, north: 0, lift: 0.4 }).a).toMatchObject({
      heightM: 9.5,
    });
    const moved = roofDataReadsOf([roof('a', boxOf(4, -5, 16, 5))], site, {
      east: 10,
      north: 0,
      lift: 0,
    });
    expect(moved.a).toMatchObject({ kind: 'roof', heightM: 9.1 });
  });

  it('a roof off the map reads nothing; one on open ground reads no building', () => {
    const reads = roofDataReadsOf(
      [roof('far', boxOf(100, 100, 108, 108)), roof('yard', boxOf(10, 10, 18, 18))],
      site,
    );
    expect(reads.far).toBeUndefined();
    expect(reads.yard).toEqual({ kind: 'no_building' });
  });

  it('grids whose bytes do not fill their cells are left out', () => {
    const broken = { ...gridToWire(grid), cols: 3 };
    expect(siteGridsOf([{ grid: broken, surround: broken }], []).areas).toEqual([]);
  });
});

describe('the ground each roof stands on (G1)', () => {
  it('a roof on its building stands on that building’s ground; a roof on a roof on its root’s', () => {
    const deck = { id: 'a', corners: HOUSE };
    const stair = { id: 's', corners: boxOf(-1, -1, 1, 1), on: 'a' };
    expect(roofGroundsOf([deck, stair], site)).toEqual([2, 2]);
  });

  it('the map moved by the line-up: the ground is read where the map lies now, never lifted', () => {
    const moved = { id: 'a', corners: boxOf(4, -5, 16, 5) };
    expect(roofGroundsOf([moved], site, { east: 10, north: 0, lift: 0.4 })).toEqual([2]);
  });

  it('a roof off the map stands on the datum', () => {
    expect(roofGroundsOf([{ id: 'far', corners: boxOf(100, 100, 108, 108) }], site)).toEqual([0]);
  });
});

describe('the scan’s buildings the drawn roofs stand on', () => {
  /** The house, and a neighbour 20 m east of it on lower ground. */
  const NEIGHBOUR = boxOf(20, -5, 28, 5);
  const two = siteGridsOf(
    [{ grid: gridToWire(grid), surround: gridToWire(grid) }],
    [
      { outline: HOUSE, groundM: 2, heightM: null, floorsAbove: null },
      { outline: NEIGHBOUR, groundM: 1, heightM: null, floorsAbove: null },
    ],
  );
  const NONE = { east: 0, north: 0, lift: 0 };

  it('no roof drawn: no building is a drawn roof’s own', () => {
    expect(ownBuildingsOf(two, [], NONE)).toEqual([]);
  });

  it('a roof drawn on part of a building: that whole building, at its own ground — the neighbour is not', () => {
    const part = { corners: boxOf(-5, -4, -1, 0) };
    expect(ownBuildingsOf(two, [part], NONE)).toEqual([{ outline: HOUSE, footM: 2 }]);
  });

  it('two roofs on one building name it once; a roof within 3 m of a wall stands on that building too', () => {
    const a = { corners: boxOf(-5, -4, -1, 0) };
    const b = { corners: boxOf(1, 0, 5, 4) };
    const beside = { corners: boxOf(28.5, -1, 32.5, 1) };
    expect(ownBuildingsOf(two, [a, b, beside], NONE)).toEqual([
      { outline: HOUSE, footM: 2 },
      { outline: NEIGHBOUR, footM: 1 },
    ]);
  });

  it('a roof on open ground, 3 m and more from every wall, has no building of its own', () => {
    expect(ownBuildingsOf(two, [{ corners: boxOf(10, 10, 14, 14) }], NONE)).toEqual([]);
  });

  it('the map moved and lifted by the line-up: the building is found where it lies now, and stands lifted', () => {
    const moved = { corners: boxOf(5, -4, 9, 0) };
    expect(ownBuildingsOf(two, [moved], { east: 10, north: 0, lift: 0.4 })).toEqual([
      { outline: boxOf(4, -5, 16, 5), footM: 2.4 },
    ]);
  });
});
