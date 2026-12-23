import { describe, expect, it } from 'vitest';
import {
  OBJECT_DRAW_CALLS_MAX,
  OBJECT_TREES_FULL,
  OBJECT_TRIANGLES_MAX,
  type ObjectToDraw,
  objectDrawCostOf,
  objectDrawPlanOf,
} from '../../src/studio/object-draw-plan';
import {
  OBJECT_KIND_FACTS,
  OBJECT_KINDS,
  OBJECT_OUTLINE_CORNERS_MAX,
  OBJECTS_MAX,
} from '../../src/studio/site-objects';

/**
 * The speed budget (PR 1): whatever a design holds, up to 500 things, the things cost
 * under 150 draw calls and 300,000 triangles; the 6 trees that matter most are drawn in full and the
 * rest cast their shade only.
 */
const things = (kinds: readonly string[], count: number): ObjectToDraw[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `t${i}`,
    kind: kinds[i % kinds.length] as string,
    rank: i,
  }));

describe('the draw plan', () => {
  it.each([
    ['500 of every kind', things(OBJECT_KINDS, OBJECTS_MAX)],
    ['500 tanks', things(['water_tank'], OBJECTS_MAX)],
    ['500 trees', things(['tree', 'palm'], OBJECTS_MAX)],
    [
      '500 of the costliest models',
      things(['ac_unit', 'hvac', 'mobile_tower', 'transformer'], OBJECTS_MAX),
    ],
  ])('%s stays inside the budget', (_name, list) => {
    const cost = objectDrawCostOf(list, objectDrawPlanOf(list));
    expect(cost.calls).toBeLessThanOrEqual(OBJECT_DRAW_CALLS_MAX);
    expect(cost.triangles).toBeLessThanOrEqual(OBJECT_TRIANGLES_MAX);
  });

  it('500 neighbours on outlines of the most corners are one merged block inside the budget', () => {
    const list = Array.from({ length: OBJECTS_MAX }, (_, i) => ({
      id: `n${i}`,
      kind: 'neighbour',
      rank: i,
      corners: OBJECT_OUTLINE_CORNERS_MAX,
    }));
    const cost = objectDrawCostOf(list, objectDrawPlanOf(list));
    expect(cost.calls).toBe(1);
    expect(cost.triangles).toBeLessThanOrEqual(OBJECT_TRIANGLES_MAX);
  });

  it('the 6 trees that matter most are drawn in full, the rest by their shade only', () => {
    const list = things(['tree'], 20);
    const plan = objectDrawPlanOf(list);
    const full = list.filter((thing) => plan.get(thing.id) === 'lod0').map((thing) => thing.id);
    expect(full).toEqual(['t0', 't1', 't2', 't3', 't4', 't5'].slice(0, OBJECT_TREES_FULL));
    expect(list.slice(OBJECT_TREES_FULL).every((thing) => plan.get(thing.id) === 'shade')).toBe(
      true,
    );
  });

  it('a small design draws every thing in full', () => {
    const list = things(['water_tank', 'dish', 'ac_unit', 'neighbour', 'other_round'], 10);
    const plan = objectDrawPlanOf(list);
    for (const thing of list) {
      const plain = OBJECT_KIND_FACTS[thing.kind as 'neighbour'].cost === null;
      expect(plan.get(thing.id)).toBe(plain ? 'box' : 'lod0');
    }
  });

  it('past the budget, the least important steps down first', () => {
    const list = things(
      OBJECT_KINDS.filter(
        (kind) =>
          OBJECT_KIND_FACTS[kind].cost !== null &&
          kind !== 'tree' &&
          kind !== 'palm' &&
          kind !== 'bush',
      ),
      60,
    );
    const plan = objectDrawPlanOf(list);
    const first = plan.get('t0');
    const last = plan.get('t59');
    const order = ['lod0', 'lod1', 'lod2', 'box'];
    expect(order.indexOf(first as string)).toBeLessThanOrEqual(order.indexOf(last as string));
  });
});
