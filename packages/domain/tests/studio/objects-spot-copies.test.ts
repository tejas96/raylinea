import { describe, expect, it } from 'vitest';
import type { GroundPoint } from '../../src/studio/ground';
import { mirroredOf, rowsOf } from '../../src/studio/objects-copies';
import { objectOfKind } from '../../src/studio/objects-edit';
import { objectFootAt, objectSpotAt } from '../../src/studio/objects-spot';
import type { RoofScene } from '../../src/studio/roof-scene';

/** Where a tap places a thing, and the copies Rows and Mirror make (frames 7, 12, 13). */
const square = (west: number, south: number, side: number): GroundPoint[] => [
  { east: west, north: south },
  { east: west + side, north: south },
  { east: west + side, north: south + side },
  { east: west, north: south + side },
];
/** A flat roof 10 m square, 6 m up; beside it a roof sloping up to the north from 3 m to 5 m. */
const SCENE: RoofScene = {
  prisms: [
    { roof: 0, part: 'body', outer: square(0, 0, 10), holes: [], footM: 0, topM: 6, top: 'roof' },
  ],
  faces: [
    {
      roof: 1,
      corners: [
        { east: 20, north: 0, up: 3 },
        { east: 30, north: 0, up: 3 },
        { east: 30, north: 10, up: 5 },
        { east: 20, north: 10, up: 5 },
      ],
      holes: [],
      edges: ['eave', 'wall', 'ridge', 'wall'],
    },
  ],
  walls: [],
  levels: [
    { footM: 0, topM: 6 },
    { footM: 0, topM: 3 },
  ],
  skins: [],
};
/** A tap straight down on a point: the sight is the same plan point at every height. */
const straightDown = (at: GroundPoint) => () => at;

describe('objectSpotAt', () => {
  it.each([
    ['on the flat roof', { east: 5, north: 5 }, 0, 6],
    ['on the sloped face, half way up', { east: 25, north: 5 }, 1, 4],
    ['on the ground beside them', { east: 15, north: 5 }, null, 0],
  ] as const)('a tap %s stands there', (_where, at, roof, up) => {
    const spot = objectSpotAt(SCENE, straightDown(at));
    expect(spot?.roof).toBe(roof);
    expect(spot?.upM).toBeCloseTo(up);
  });

  it('a sight that meets a house’s wall first stands nowhere: never on the ground behind it', () => {
    // Coming down from the west, the sight meets the flat roof's west wall 3 m up, under its top.
    const throughWall = (up: number) => ({ east: (3 - up) * 0.5, north: 5 });
    expect(objectSpotAt(SCENE, throughWall)).toBeNull();
    // The same slant a little east meets the top first: the thing stands on the roof.
    expect(objectSpotAt(SCENE, (up) => ({ east: (9 - up) * 0.5, north: 5 }))?.roof).toBe(0);
  });

  it('a tap off the map places nothing', () => {
    expect(objectSpotAt(SCENE, () => null)).toBeNull();
  });

  it('a thing stands on its roof’s top there, which follows the roof', () => {
    expect(objectFootAt(SCENE, 1, { east: 25, north: 9.5 })).toBeCloseTo(4.9);
    expect(objectFootAt(SCENE, null, { east: 5, north: 5 })).toBe(0);
  });
});

describe('rows and mirror', () => {
  const vent = objectOfKind('v', 'turbo_vent', { at: { east: 2, north: 2 }, on: 'r' });
  const width = vent.width.metres;

  it('rows of 3 across and 2 down make 5 copies, a gap apart, the picked thing first', () => {
    const copies = rowsOf(vent, { across: 3, down: 2, gapM: 0.5 }, ['a', 'b', 'c', 'd', 'e']);
    expect(copies.map((copy) => copy.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(copies[0]?.at.east).toBeCloseTo(2 + width + 0.5);
    expect(copies[2]?.at.north).toBeCloseTo(2 - vent.depth.metres - 0.5);
    expect(copies.every((copy) => copy.found === undefined && copy.on === 'r')).toBe(true);
  });

  it('a turned thing’s rows run along its own sides', () => {
    const turned = { ...vent, turnDeg: 90 };
    const [first] = rowsOf(turned, { across: 2, down: 1, gapM: 0 }, ['a']);
    expect(first?.at.east).toBeCloseTo(2);
    expect(first?.at.north).toBeCloseTo(2 - width);
  });

  it('mirror across the middle line along the side tapped puts the copy on the other side', () => {
    // A tap by the west side: the line runs south to north through the middle (5, 5).
    const copy = mirroredOf(vent, square(0, 0, 10), { east: 0.2, north: 5 }, 'm');
    expect(copy.at.east).toBeCloseTo(8);
    expect(copy.at.north).toBeCloseTo(2);
    expect(copy.id).toBe('m');
  });
});
