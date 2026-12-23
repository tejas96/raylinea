import { describe, expect, it } from 'vitest';
import type { Roof } from '../../src/studio/document';
import type { GroundPoint } from '../../src/studio/ground';
import { sunTakenMostOf, sunTakenOf } from '../../src/studio/objects-best-spot';

/**
 * The Sun label's share (frames 14 and 15): the most of any one roof's yearly sun a
 * thing takes — a thing on its roof (on a slope too), a tree on the ground beside it, a find —
 * where only the part of it above another roof's top can shade that roof, and a hole is no roof.
 */
const square = (west: number, south: number, size: number): GroundPoint[] => [
  { east: west, north: south },
  { east: west + size, north: south },
  { east: west + size, north: south + size },
  { east: west, north: south + size },
];
const roof = (id: string, corners: GroundPoint[], hole = false): Roof =>
  ({
    id,
    corners,
    edges: corners.map(() => 'traced'),
    tracedOn: 'sky',
    height: null,
    ...(hole ? { kind: { is: 'hole', setBy: 'person' } } : {}),
  }) as Roof;
/** Sangli, where the sun stands in the south most of the year. */
const PLACE = { latitude: 16.84, longitude: 74.6 };
const YEAR = 2026;
const MAIN = roof('main', square(0, 0, 10));
/** A thing 1 m square: where it stands, its foot and height, the roof it is on. */
const thing = (at: GroundPoint, footM: number, heightM: number, on: number | null) => ({
  at,
  halfWidth: 0.5,
  halfDepth: 0.5,
  footM,
  heightM,
  on,
  place: PLACE,
  year: YEAR,
});
const own = (heightM: number, corners: readonly GroundPoint[], at: GroundPoint) =>
  sunTakenOf({
    ...thing(at, 0, heightM, null),
    keepClearM: 0,
    roof: corners,
  });

describe('the share of a roof’s sun a thing takes', () => {
  it('a thing on its roof takes what its own height casts there, on a slope too', () => {
    const at = { east: 5, north: 5 };
    const flat = sunTakenMostOf({
      ...thing(at, 9, 1.5, 0),
      roofs: [MAIN],
      levels: [{ topM: 9 }],
    });
    expect(flat).toBeGreaterThan(0);
    expect(flat).toBeCloseTo(own(1.5, MAIN.corners, at), 9);
    // Near the ridge of a roof whose low edge is 9 m, the face stands at 12 m: still 1.5 m tall.
    const sloped = sunTakenMostOf({
      ...thing(at, 12, 1.5, 0),
      roofs: [MAIN],
      levels: [{ topM: 9 }],
    });
    expect(sloped).toBeCloseTo(flat, 9);
  });

  it.each([
    ['as tall as the roof', 9],
    ['under the roof’s top', 6],
  ])('a tree south of the roof %s takes none of its sun', (_, heightM) => {
    const tree = thing({ east: 5, north: -2 }, 0, heightM, null);
    expect(sunTakenMostOf({ ...tree, roofs: [MAIN], levels: [{ topM: 9 }] })).toBe(0);
  });

  it('a tree south of the roof that stands over its top takes some, more as it grows', () => {
    const at = { east: 5, north: -2 };
    const levels = [{ topM: 9 }];
    const low = sunTakenMostOf({ ...thing(at, 0, 13, null), roofs: [MAIN], levels });
    const tall = sunTakenMostOf({ ...thing(at, 0, 17, null), roofs: [MAIN], levels });
    expect(low).toBeGreaterThan(0);
    expect(tall).toBeGreaterThan(low);
  });

  it('of two roofs it shades, the share is the larger, never their sum', () => {
    const at = { east: 5, north: -2 };
    const small = roof('small', square(3, 0, 4));
    const levels = [{ topM: 9 }, { topM: 9 }];
    const onMain = own(4, MAIN.corners, at);
    const onSmall = own(4, small.corners, at);
    expect(onMain).toBeGreaterThan(0);
    expect(onSmall).toBeGreaterThan(onMain);
    const both = sunTakenMostOf({ ...thing(at, 0, 13, null), roofs: [MAIN, small], levels });
    expect(both).toBeCloseTo(Math.max(onMain, onSmall), 9);
    expect(both).toBeLessThan(onMain + onSmall);
  });

  it('a hole is not a roof of its own; with no roof, none', () => {
    const at = { east: 5, north: -2 };
    const hole = roof('hole', square(4, 0, 1), true);
    const levels = [{ topM: 9 }, { topM: 9 }];
    const tree = thing(at, 0, 13, null);
    const withHole = sunTakenMostOf({ ...tree, roofs: [MAIN, hole], levels });
    expect(withHole).toBeCloseTo(sunTakenMostOf({ ...tree, roofs: [MAIN], levels }), 9);
    expect(sunTakenMostOf({ ...tree, roofs: [], levels: [] })).toBe(0);
  });
});
