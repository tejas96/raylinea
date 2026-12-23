import { describe, expect, it } from 'vitest';
import { EMPTY_STUDIO_DOCUMENT, type Roof } from '../../src/studio/document';
import { objectOfKind, objectsAdded, objectsOf } from '../../src/studio/objects-edit';
import {
  type HandleCorner,
  objectResized,
  resizedBy,
  resizedFromCorner,
  resizedFromRim,
  sizeHandlesAt,
  thingOutline,
} from '../../src/studio/objects-resize';
import { OBJECT_SIZE_MAX_M, OBJECT_SIZE_MIN_M } from '../../src/studio/site-objects';

/**
 * A thing resized by a handle on the map (owner 2026-12-05, the POC's corner
 * handles): the corner across stays where it was, the thing's middle follows, and its turn holds.
 */
const box = { at: { east: 10, north: 20 }, width: 2, depth: 1, turnDeg: 0 };
const NE: HandleCorner = { across: 1, along: 1 };
const SW: HandleCorner = { across: -1, along: -1 };

describe('resizedFromCorner', () => {
  it.each([
    // The north-east corner pulled 1 m east and 0.5 m north: the south-west corner stays.
    [
      'grows',
      NE,
      { east: 12, north: 21 },
      { width: 3, depth: 1.5, at: { east: 10.5, north: 20.25 } },
    ],
    [
      'shrinks',
      NE,
      { east: 10, north: 20 },
      { width: 1, depth: 0.5, at: { east: 9.5, north: 19.75 } },
    ],
    // The south-west corner pulled out: the north-east corner stays.
    [
      'from the far corner',
      SW,
      { east: 8, north: 19 },
      { width: 3, depth: 1.5, at: { east: 9.5, north: 19.75 } },
    ],
  ])('%s', (_name, corner, pointer, want) => {
    const got = resizedFromCorner(box, corner, pointer);
    expect(got.width).toBeCloseTo(want.width, 9);
    expect(got.depth).toBeCloseTo(want.depth, 9);
    expect(got.at.east).toBeCloseTo(want.at.east, 9);
    expect(got.at.north).toBeCloseTo(want.at.north, 9);
  });

  it('never folds past the corner across: it stops at the smallest size', () => {
    const got = resizedFromCorner(box, NE, { east: 0, north: 0 });
    expect(got.width).toBe(OBJECT_SIZE_MIN_M);
    expect(got.depth).toBe(OBJECT_SIZE_MIN_M);
    // The corner across holds: the middle is half the smallest size in from it.
    expect(got.at.east).toBeCloseTo(9 + OBJECT_SIZE_MIN_M / 2, 9);
    expect(got.at.north).toBeCloseTo(19.5 + OBJECT_SIZE_MIN_M / 2, 9);
  });

  it('a turned thing grows along its own sides', () => {
    // Turned 90° clockwise: its width runs north–south, its depth east–west.
    const turned = { ...box, turnDeg: 90 };
    // NE in its own sides stands at east +0.5, north −1 on the ground.
    const got = resizedFromCorner(turned, NE, { east: 11, north: 18 });
    expect(got.width).toBeCloseTo(3, 9);
    expect(got.depth).toBeCloseTo(1.5, 9);
    expect(got.at.east).toBeCloseTo(10.25, 9);
    expect(got.at.north).toBeCloseTo(19.5, 9);
  });
});

describe('resizedFromRim', () => {
  it.each([
    ['the rim pulled out sets the width across', { east: 13, north: 24 }, 10],
    ['at the middle it stops at the smallest', { east: 10, north: 20 }, OBJECT_SIZE_MIN_M],
    ['far out it stops at the largest', { east: 500, north: 20 }, OBJECT_SIZE_MAX_M],
  ])('%s', (_name, pointer, width) => {
    expect(resizedFromRim(box.at, pointer)).toBeCloseTo(width, 9);
  });
});

describe('sizeHandlesAt and resizedBy', () => {
  it('a box has a handle at each corner, at its turn', () => {
    const handles = sizeHandlesAt({ ...box, turnDeg: 90 }, false);
    expect(handles).toHaveLength(4);
    const ne = handles.find((h) => h.corner?.across === 1 && h.corner.along === 1);
    expect(ne?.at.east).toBeCloseTo(10.5, 9);
    expect(ne?.at.north).toBeCloseTo(19, 9);
  });

  it('a round thing has one, on its rim', () => {
    const [rim, ...rest] = sizeHandlesAt(box, true);
    expect(rest).toHaveLength(0);
    expect(rim).toEqual({ at: { east: 11, north: 20 }, corner: null });
  });

  it.each([
    [
      'a corner moves the middle by half the pull',
      NE,
      { east: 12, north: 21 },
      { width: 3, depth: 1.5, moved: { east: 0.5, north: 0.25 } },
    ],
    [
      'the rim keeps the middle and one width across',
      null,
      { east: 13, north: 20 },
      { width: 6, depth: 6, moved: { east: 0, north: 0 } },
    ],
  ] as const)('%s', (_name, corner, pointer, want) => {
    const got = resizedBy(box, corner, pointer);
    expect(got.width).toBeCloseTo(want.width, 9);
    expect(got.depth).toBeCloseTo(want.depth, 9);
    expect(got.moved.east).toBeCloseTo(want.moved.east, 9);
    expect(got.moved.north).toBeCloseTo(want.moved.north, 9);
  });
});

describe('thingOutline', () => {
  it('a box is its four corners, as its handles stand', () => {
    expect(thingOutline(box, false)).toEqual(sizeHandlesAt(box, false).map((h) => h.at));
  });

  it('a round thing is corners round its rim, each half its width from its middle', () => {
    const rim = thingOutline({ ...box, depth: 2 }, true);
    expect(rim).toHaveLength(8);
    for (const p of rim) {
      expect(Math.hypot(p.east - box.at.east, p.north - box.at.north)).toBeCloseTo(1, 9);
    }
  });
});

describe('objectResized', () => {
  const tank = objectOfKind('t1', 'ac_unit', { at: { east: 1, north: 2 }, on: null });
  const ring = objectOfKind('r1', 'other_round', { at: { east: 1, north: 2 }, on: null });
  const doc = objectsAdded(EMPTY_STUDIO_DOCUMENT, [tank, ring]);
  if (doc === null) throw new Error('fits');

  it('sets both sizes and the middle, as set by a person', () => {
    const after = objectResized(doc, 't1', { width: 3, depth: 2, at: { east: 4, north: 5 } });
    const thing = objectsOf(after).find((o) => o.id === 't1');
    expect(thing?.width).toEqual({ metres: 3, setBy: 'person' });
    expect(thing?.depth).toEqual({ metres: 2, setBy: 'person' });
    expect(thing?.at).toEqual({ east: 4, north: 5 });
  });

  it('a round thing keeps one width across', () => {
    const after = objectResized(doc, 'r1', { width: 3, depth: 2, at: { east: 1, north: 2 } });
    const thing = objectsOf(after).find((o) => o.id === 'r1');
    expect(thing?.depth).toEqual(thing?.width);
  });

  it('holds each size inside its ends', () => {
    const after = objectResized(doc, 't1', { width: 0, depth: 1e6, at: { east: 1, north: 2 } });
    const thing = objectsOf(after).find((o) => o.id === 't1');
    expect(thing?.width.metres).toBe(OBJECT_SIZE_MIN_M);
    expect(thing?.depth.metres).toBe(OBJECT_SIZE_MAX_M);
  });

  it('a middle moved off its roof stands where it now is, as a drag leaves it', () => {
    const square = (id: string, east: number): Roof => ({
      id,
      corners: [
        { east, north: 0 },
        { east: east + 4, north: 0 },
        { east: east + 4, north: 4 },
        { east, north: 4 },
      ],
      edges: ['traced', 'traced', 'traced', 'traced'],
      tracedOn: 'sky',
      height: null,
    });
    const onA = objectOfKind('s1', 'ac_unit', { at: { east: 1, north: 1 }, on: 'a' });
    const twoRoofs = objectsAdded(
      { ...EMPTY_STUDIO_DOCUMENT, roofs: [square('a', 0), square('b', 10)] },
      [onA],
    );
    if (twoRoofs === null) throw new Error('fits');
    const onB = objectResized(twoRoofs, 's1', { width: 1, depth: 1, at: { east: 11, north: 1 } });
    expect(objectsOf(onB)[0]?.on).toBe('b');
    const ground = objectResized(twoRoofs, 's1', { width: 1, depth: 1, at: { east: 7, north: 1 } });
    expect(objectsOf(ground)[0]).not.toHaveProperty('on');
  });
});
