import { describe, expect, it } from 'vitest';
import type { StudioDocument } from '../../src/studio/document';
import { objectOfKind } from '../../src/studio/objects-edit';
import { OBJECT_PRISM_ROOF, objectShadeOf } from '../../src/studio/objects-shade';
import type { RoofScene } from '../../src/studio/roof-scene';
import type { SiteObject } from '../../src/studio/site-objects';
import { box, designOf, roofOf } from './roof-meet-support';

/**
 * The things in the one shade model (review fix): a hand-added thing casts from its
 * shade shapes on its roof's top; a found thing casts nothing of its own; a found thing turned to
 * cast none cuts the scan there; a see-through shape casts nothing.
 */
const ROOF = roofOf('r', box(0, 0, 10, 10));
const SCENE: Pick<RoofScene, 'prisms' | 'faces' | 'levels'> = {
  prisms: [
    { roof: 0, part: 'body', outer: box(0, 0, 10, 10), holes: [], footM: 0, topM: 6, top: 'roof' },
  ],
  faces: [],
  levels: [{ footM: 0, topM: 6 }],
};
const tank = objectOfKind('t', 'water_tank', { at: { east: 5, north: 5 }, on: 'r' });
const tree = objectOfKind('g', 'tree', { at: { east: 20, north: 5 }, on: null });
const with_ = (...objects: SiteObject[]): StudioDocument => ({ ...designOf(ROOF), objects });
const off = { on: false, setBy: 'person' } as const;

describe('objectShadeOf', () => {
  it('a hand-added tank casts from its shade shape, standing on the roof’s top', () => {
    const { prisms, cuts } = objectShadeOf(with_(tank), SCENE);
    expect(prisms).toHaveLength(1);
    expect(prisms[0]?.roof).toBe(OBJECT_PRISM_ROOF);
    expect(prisms[0]?.footM).toBe(6);
    expect(prisms[0]?.topM).toBeGreaterThan(6.5);
    expect(cuts).toEqual([]);
  });

  it('a hand-added thing turned to cast none casts nothing', () => {
    expect(objectShadeOf(with_({ ...tank, castsShadow: off }), SCENE).prisms).toEqual([]);
  });

  it('a found tree keeps the scan’s shade: it casts nothing of its own and cuts nothing', () => {
    expect(objectShadeOf(with_({ ...tree, found: 'tree:20:5' }), SCENE)).toEqual({
      prisms: [],
      cuts: [],
    });
  });

  it('a found tree turned to cast none cuts the scan at its place, to its top', () => {
    const { prisms, cuts } = objectShadeOf(
      with_({ ...tree, found: 'tree:20:5', castsShadow: off }),
      SCENE,
    );
    expect(prisms).toEqual([]);
    expect(cuts).toHaveLength(1);
    expect(cuts[0]?.topM).toBeCloseTo(tree.height.metres);
    expect(cuts[0]?.outline).toHaveLength(4);
  });

  it('a fence casts with its opacity: the spots behind it keep what it lets through', () => {
    const fence = objectOfKind('f', 'fence', { at: { east: 20, north: 0 }, on: null });
    const [solid] = objectShadeOf(with_(fence), SCENE).prisms;
    expect(solid?.opacity).toBeGreaterThan(0);
    expect(solid?.opacity).toBeLessThan(0.5);
  });

  it('a tree’s crown carries its opacity; a solid tank carries none — it stops all the sun', () => {
    const tree = objectOfKind('t', 'tree', { at: { east: 20, north: 0 }, on: null });
    const tank = objectOfKind('k', 'water_tank', { at: { east: 2, north: 2 }, on: null });
    const crowns = objectShadeOf(with_(tree), SCENE).prisms.filter((p) => p.opacity !== undefined);
    expect(crowns.length).toBeGreaterThan(0);
    expect(objectShadeOf(with_(tank), SCENE).prisms.every((p) => p.opacity === undefined)).toBe(
      true,
    );
  });
});
