import { describe, expect, it } from 'vitest';
import { EMPTY_STUDIO_DOCUMENT } from '../../src/studio/document';
import { objectOfKind, objectShaped, objectsAdded, objectsOf } from '../../src/studio/objects-edit';
import {
  OBJECT_KIND_FACTS,
  objectFactsOf,
  objectShapeOf,
  objectTurnable,
} from '../../src/studio/site-objects';

/**
 * A thing's shape in plan as a person sets it (owner 2026-12-05, the POC's Shape:
 * Rectangle or Circle): absent, its kind's own; a shape other than its kind's draws a plain block
 * of that shape, its model left aside (owner pick, the plan of 2026-12-05).
 */
const place = { at: { east: 0, north: 0 }, on: null };
const ac = objectOfKind('a1', 'ac_unit', place);
const tank = objectOfKind('t1', 'water_tank', place);
const tree = objectOfKind('r1', 'tree', place);
const doc = objectsAdded(EMPTY_STUDIO_DOCUMENT, [ac, tank, tree]);
if (doc === null) throw new Error('fits');
const thing = (d: typeof EMPTY_STUDIO_DOCUMENT, id: string) => {
  const found = objectsOf(d).find((o) => o.id === id);
  if (found === undefined) throw new Error(id);
  return found;
};

describe('objectShapeOf and objectFactsOf', () => {
  it.each([
    ['an AC unit is a box', ac, 'box'],
    ['a water tank is round', tank, 'round'],
    ['a tree is round', tree, 'round'],
    ['a person’s shape wins', { ...ac, shape: 'round' as const }, 'round'],
  ])('%s', (_name, object, shape) => {
    expect(objectShapeOf(object)).toBe(shape);
  });

  it('its kind’s own shape keeps its model', () => {
    expect(objectFactsOf({ ...tank, shape: 'round' })).toBe(OBJECT_KIND_FACTS.water_tank);
  });

  it.each([
    ['a box kind made round is a plain round', { ...ac, shape: 'round' as const }, 'round'],
    ['a round model made a box is a plain box', { ...tank, shape: 'box' as const }, 'box'],
  ])('%s, with no model', (_name, object, form) => {
    const facts = objectFactsOf(object);
    expect(facts.form).toBe(form);
    expect(facts.model).toBeNull();
    expect(facts.cost).toBeNull();
  });
});

describe('objectShaped', () => {
  it('a box made round keeps one width across, and has no turn to set', () => {
    const round = thing(objectShaped(doc, 'a1', 'round'), 'a1');
    expect(round.shape).toBe('round');
    expect(round.depth).toEqual(round.width);
    expect(objectTurnable(round)).toBe(false);
  });

  it('back to its kind’s own shape leaves no field behind', () => {
    const round = objectShaped(doc, 'a1', 'round');
    expect(thing(objectShaped(round, 'a1', 'box'), 'a1')).not.toHaveProperty('shape');
  });

  it('a round tank made a box may be turned', () => {
    const box = thing(objectShaped(doc, 't1', 'box'), 't1');
    expect(box.shape).toBe('box');
    expect(objectTurnable(box)).toBe(true);
  });

  it('its own shape again changes nothing', () => {
    expect(objectShaped(doc, 't1', 'round')).toBe(doc);
  });
});
