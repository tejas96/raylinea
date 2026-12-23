import { describe, expect, it } from 'vitest';
import type { GroundPoint } from '../../src/studio/ground';
import {
  type ObjectSide,
  objectGapSet,
  objectPulled,
  objectSideLengths,
} from '../../src/studio/objects-sides';

/** A thing's lengths to the two nearest sides, and a length typed (frames 7, 10). */
const ring = (corners: readonly GroundPoint[]): ObjectSide[] =>
  corners.map((from, i) => ({ from, to: corners[(i + 1) % corners.length] as GroundPoint }));
/** A roof 10 m east by 8 m north. */
const ROOF = ring([
  { east: 0, north: 0 },
  { east: 10, north: 0 },
  { east: 10, north: 8 },
  { east: 0, north: 8 },
]);
const box = (east: number, north: number, turnDeg = 0) => ({
  at: { east, north },
  halfWidth: 0.5,
  halfDepth: 0.5,
  turnDeg,
});

describe('objectSideLengths', () => {
  it('measures the clear gap from the thing’s edge to the two nearest sides, each its own way', () => {
    const [first, second] = objectSideLengths(box(2, 3), ROOF);
    // West side: 2 m to the middle, 1.5 m clear; south side: 3 m to the middle, 2.5 m clear.
    expect(first?.side).toBe(3);
    expect(first?.metres).toBeCloseTo(1.5);
    expect(first?.from).toEqual({ east: 1.5, north: 3 });
    expect(first?.to).toEqual({ east: 0, north: 3 });
    expect(second?.side).toBe(0);
    expect(second?.metres).toBeCloseTo(2.5);
  });

  it('never gives two lengths the same way: the far east side is passed over for the south', () => {
    // 0.95 m clear of the west and 1.55 m of the east are both across; the second is the south.
    const lengths = objectSideLengths(
      { ...box(1.2, 3.8), halfWidth: 0.25 },
      ring([
        { east: 0, north: 0 },
        { east: 3, north: 0 },
        { east: 3, north: 8 },
        { east: 0, north: 8 },
      ]),
    );
    expect(lengths.map((length) => length.side)).toEqual([3, 0]);
  });

  it('reads a turned thing’s reach along the way it is measured', () => {
    // Turned 45°, a 1 m square reaches √2 / 2 m toward the west side.
    const [first] = objectSideLengths(box(2, 3, 45), ROOF);
    expect(first?.metres).toBeCloseTo(2 - Math.SQRT1_2);
  });

  it('measures only to a side it stands square beside: never on a slant to a side’s end', () => {
    // A wall's short end at the north-east corner: the thing is not beside it, so its gap is to the
    // north side itself, square to it.
    const end: ObjectSide = { from: { east: 10, north: 7.8 }, to: { east: 9.8, north: 7.8 } };
    const lengths = objectSideLengths(box(8.5, 7), [...ROOF, end]);
    expect(lengths.map((length) => length.side)).toEqual([2, 1]);
    expect(lengths[0]?.metres).toBeCloseTo(0.5);
  });

  it('gives 0 where the thing passes a side, and nothing with no sides', () => {
    expect(objectSideLengths(box(0.2, 3), ROOF)[0]?.metres).toBe(0);
    expect(objectSideLengths(box(0.2, 3), ROOF)[0]?.clearM).toBeCloseTo(-0.3);
    expect(objectSideLengths(box(2, 3), [])).toEqual([]);
  });
});

describe('objectGapSet', () => {
  it('moves the thing along the length until its gap is the length typed', () => {
    const [first] = objectSideLengths(box(2, 3), ROOF);
    if (first === undefined) throw new Error('no length');
    const at = objectGapSet({ east: 2, north: 3 }, first, 0.5);
    expect(at.east).toBeCloseTo(1);
    expect(at.north).toBeCloseTo(3);
    expect(objectSideLengths(box(at.east, at.north), ROOF)[0]?.metres).toBeCloseTo(0.5);
  });
});

describe('objectPulled', () => {
  it.each([
    ['0.2 m off the west wall: flush to it, the wall a guide', 0.7, 3, { east: 0.5, north: 3 }, 1],
    ['exactly at the reach: still pulled', 1, 3, { east: 0.5, north: 3 }, 1],
    ['just past the reach: stays', 1.01, 3, { east: 1.01, north: 3 }, 0],
    ['in the south-west corner: flush to both, two guides', 0.7, 0.7, { east: 0.5, north: 0.5 }, 2],
    ['passing the west side by 0.3 m: pushed back flush', 0.2, 3, { east: 0.5, north: 3 }, 1],
  ])('%s', (_case, east, north, at, guides) => {
    const pull = objectPulled(box(east, north), ROOF, 0.5);
    expect(pull.at.east).toBeCloseTo(at.east);
    expect(pull.at.north).toBeCloseTo(at.north);
    expect(pull.guides).toHaveLength(guides);
  });

  it('draws the guide along the side it was pulled to', () => {
    const [guide] = objectPulled(box(0.7, 3), ROOF, 0.5).guides;
    expect(guide?.through).toEqual({ east: 0, north: 8 });
    expect(guide?.way.north).toBeCloseTo(-1);
  });
});
