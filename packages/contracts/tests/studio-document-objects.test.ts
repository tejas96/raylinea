import {
  OBJECT_FOUND_KEY_MAX,
  OBJECT_OUTLINE_CORNERS_MAX,
  OBJECT_OUTLINE_CORNERS_TOTAL_MAX,
  OBJECTS_MAX,
} from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { studioDocumentSchema } from '../src';

/**
 * What stands on and round the roof (`objects`), read one release before any studio
 * writes it (`CLAUDE.md` §8, expand then contract): a design from before it reads with none; a
 * design that carries it reads back as sent, each size with its tier; past the cap, a repeated id
 * or a field it does not know is refused.
 */
const base = { schemaVersion: 1, picture: null, drawnOn: null, roofs: [], pictureScale: 1 };
const id = (n: number) => `6f1e8c2a-0b7d-4c35-9a51-${String(n).padStart(12, '0')}`;
const corners = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ east: i, north: i % 2 }));
const tank = (n: number) => ({
  id: id(n),
  kind: 'water_tank',
  at: { east: 1.23, north: -2.35 },
  turnDeg: 90,
  on: id(9999),
  width: { metres: 1.16, setBy: 'system', tier: 'assumed' },
  depth: { metres: 1.31, setBy: 'system', tier: 'assumed' },
  height: { metres: 1.54, setBy: 'system', tier: 'derived' },
});

describe('objects on the stored design', () => {
  it('a design from before the Objects step reads, with none', () => {
    const read = studioDocumentSchema.safeParse(base);
    expect(read.success).toBe(true);
    expect(read.success && read.data.objects).toBeUndefined();
    expect(read.success && read.data.objectsSettled).toBeUndefined();
  });

  it('a design with things reads back as sent, each size with its tier', () => {
    const thing = {
      ...tank(1),
      keepClear: { metres: 0.5, setBy: 'person', tier: 'estimated' },
      castsShadow: { on: false, setBy: 'person' },
      blocksPanels: { on: true, setBy: 'system' },
      outline: [
        { east: 0, north: 0 },
        { east: 4, north: 0 },
        { east: 4, north: 3 },
      ],
      found: 'tree:12.5:-3.0',
      locked: true,
      shape: 'round',
    };
    const read = studioDocumentSchema.safeParse({
      ...base,
      objects: [thing],
      objectsSettled: ['tree:12.5:-3.0'],
    });
    expect(read.success && read.data.objects).toEqual([thing]);
    expect(read.success && read.data.objectsSettled).toEqual(['tree:12.5:-3.0']);
  });

  it('a shape it does not know is refused', () => {
    const read = studioDocumentSchema.safeParse({
      ...base,
      objects: [{ ...tank(1), shape: 'star' }],
    });
    expect(read.success).toBe(false);
  });

  it('outlines up to the design’s total read', () => {
    const outlined = Array.from(
      { length: OBJECT_OUTLINE_CORNERS_TOTAL_MAX / OBJECT_OUTLINE_CORNERS_MAX },
      (_, n) => ({ ...tank(n), outline: corners(OBJECT_OUTLINE_CORNERS_MAX) }),
    );
    expect(studioDocumentSchema.safeParse({ ...base, objects: outlined }).success).toBe(true);
  });

  it(`holds up to ${OBJECTS_MAX} things, and refuses one more`, () => {
    const full = Array.from({ length: OBJECTS_MAX }, (_, n) => tank(n));
    expect(studioDocumentSchema.safeParse({ ...base, objects: full }).success).toBe(true);
    expect(
      studioDocumentSchema.safeParse({ ...base, objects: [...full, tank(OBJECTS_MAX)] }).success,
    ).toBe(false);
  });

  it.each([
    ['two things with one id', [tank(1), tank(1)]],
    ['a field it does not know', [{ ...tank(1), colour: 'red' }]],
    ['a size with no setter', [{ ...tank(1), height: { metres: 2 } }]],
    [
      'a tier it does not know',
      [{ ...tank(1), height: { metres: 2, setBy: 'system', tier: 'guessed' } }],
    ],
    ['a kind that is no stored name', [{ ...tank(1), kind: 'Water Tank' }]],
    ['a height of nothing', [{ ...tank(1), height: { metres: 0, setBy: 'person' } }]],
    [
      'an outline of two corners',
      [
        {
          ...tank(1),
          outline: [
            { east: 0, north: 0 },
            { east: 1, north: 0 },
          ],
        },
      ],
    ],
  ])('%s is refused', (_why, objects) => {
    expect(studioDocumentSchema.safeParse({ ...base, objects }).success).toBe(false);
  });

  it.each([
    [
      'an outline past its corners',
      [{ ...tank(1), outline: corners(OBJECT_OUTLINE_CORNERS_MAX + 1) }],
    ],
    [
      'outlines past the design’s total',
      Array.from(
        { length: OBJECT_OUTLINE_CORNERS_TOTAL_MAX / OBJECT_OUTLINE_CORNERS_MAX + 1 },
        (_, n) => ({ ...tank(n), outline: corners(OBJECT_OUTLINE_CORNERS_MAX) }),
      ),
    ],
    ['a found key past its length', [{ ...tank(1), found: 'k'.repeat(OBJECT_FOUND_KEY_MAX + 1) }]],
  ])('%s is refused, so a design at every cap stays a save the api reads', (_why, objects) => {
    expect(studioDocumentSchema.safeParse({ ...base, objects }).success).toBe(false);
  });
});
