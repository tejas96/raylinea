import { describe, expect, it } from 'vitest';
import type { Roof, StudioDocument } from '../../src/studio/document';
import { historyAfter, historyOf, historyUndone } from '../../src/studio/history';
import { objectOfKind } from '../../src/studio/objects-edit';
import { historyWithObjectsRiding, objectsRiding } from '../../src/studio/objects-ride';
import { box, designOf, roofOf } from './roof-meet-support';

/**
 * A thing rides with its roof (review fix): a roof moved or turned whole takes its
 * things the same way; a roof deleted takes them with it; a reshaped roof leaves them; a thing on
 * the ground or another roof stays; one Undo brings roof and things back together.
 */
const A = roofOf('a', box(0, 0, 8, 6));
const B = roofOf('b', box(20, 0, 8, 6));
const onA = objectOfKind('t1', 'water_tank', { at: { east: 2, north: 2 }, on: 'a' });
const onB = objectOfKind('t2', 'dish', { at: { east: 22, north: 2 }, on: 'b' });
const ground = objectOfKind('t3', 'tree', { at: { east: -5, north: -5 }, on: null });
const design = (...roofs: Roof[]): StudioDocument => ({
  ...designOf(...roofs),
  objects: [onA, onB, ground],
});
const shifted = (roof: Roof, east: number, north: number): Roof => ({
  ...roof,
  corners: roof.corners.map((c) => ({ east: c.east + east, north: c.north + north })),
});
const turned90 = (roof: Roof): Roof => ({
  ...roof,
  // Counter-clockwise a quarter about the first corner (0, 0).
  corners: roof.corners.map((c) => ({ east: -c.north, north: c.east })),
});
const at = (doc: StudioDocument, id: string) => doc.objects?.find((o) => o.id === id);

describe('objectsRiding', () => {
  it('a roof moved whole takes its things the same way; the others stay', () => {
    const after = objectsRiding(design(A, B), design(shifted(A, 3, -1), B));
    expect(at(after, 't1')?.at).toEqual({ east: 5, north: 1 });
    expect(at(after, 't2')?.at).toEqual(onB.at);
    expect(at(after, 't3')?.at).toEqual(ground.at);
  });

  it('a roof turned whole turns its things about it, and their turn with it', () => {
    const after = objectsRiding(design(A, B), design(turned90(A), B));
    const tank = at(after, 't1');
    expect(tank?.at.east).toBeCloseTo(-2);
    expect(tank?.at.north).toBeCloseTo(2);
    expect(tank?.turnDeg).toBeCloseTo(-90);
  });

  it('a roof deleted takes its things with it', () => {
    const after = objectsRiding(design(A, B), design(B));
    expect(after.objects?.map((o) => o.id)).toEqual(['t2', 't3']);
  });

  it('a reshaped roof leaves its things where they stand', () => {
    const reshaped: Roof = {
      ...A,
      corners: A.corners.map((c, i) => (i === 2 ? { east: 10, north: 7 } : c)),
    };
    const before = design(A, B);
    const next = design(reshaped, B);
    expect(objectsRiding(before, next)).toBe(next);
  });

  it('one Undo brings the roof and its things back together', () => {
    const start = historyOf(design(A, B));
    const moved = historyWithObjectsRiding(start, historyAfter(start, design(shifted(A, 3, 0), B)));
    expect(at(moved.present, 't1')?.at).toEqual({ east: 5, north: 2 });
    const back = historyUndone(moved);
    expect(at(back.present, 't1')?.at).toEqual(onA.at);
    expect(historyWithObjectsRiding(moved, back)).toBe(back);
  });
});
