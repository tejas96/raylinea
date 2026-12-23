import { describe, expect, it } from 'vitest';
import { GROUND_REACH_M } from '../../src/studio/document';
import { OBJECT_TABS } from '../../src/studio/object-kind-facts';
import {
  foundKeyOf,
  OBJECT_FOUND_KEY_MAX,
  OBJECT_KIND_FACTS,
  OBJECT_KINDS,
  objectKeepClearOf,
  objectKindOf,
  objectKindsListed,
  objectKindsOn,
  objectRoundInPlan,
  objectSwitchOf,
  objectsTurnedOff,
  objectTileOf,
  objectToCentimetre,
  objectTypeByHeight,
  objectTypesOf,
  type SiteObject,
} from '../../src/studio/site-objects';

/**
 * The kind list and the stored thing (PR 1): a kind this studio does not know reads
 * as a plain box; a switch a person turned off is kept for the Result step.
 */
const tank = (over: Partial<SiteObject> = {}): SiteObject => ({
  id: 'a',
  kind: 'water_tank',
  at: { east: 1.234, north: -2.345 },
  turnDeg: 0,
  width: { metres: 1.156, setBy: 'system', tier: 'assumed' },
  depth: { metres: 1.306, setBy: 'system', tier: 'assumed' },
  height: { metres: 1.5412, setBy: 'system', tier: 'derived' },
  ...over,
});

describe('the kind list', () => {
  it('every tab has kinds, and every kind sits in one tab', () => {
    const all = OBJECT_TABS.flatMap((tab) => objectKindsOn(tab));
    expect(new Set(all).size).toBe(OBJECT_KINDS.length);
    for (const tab of OBJECT_TABS) expect(objectKindsOn(tab).length).toBeGreaterThan(5);
  });

  it('the + list shows one Water tank; its three types are asked after (owner 2026-12-05)', () => {
    const roof = objectKindsListed('roof', []);
    expect(roof.filter((kind) => kind.startsWith('water_tank'))).toEqual(['water_tank']);
    expect(objectTypesOf('water_tank')).toEqual([
      'water_tank',
      'water_tank_stand',
      'water_tank_rcc',
    ]);
    expect(objectTypesOf('water_tank_rcc')).toEqual(objectTypesOf('water_tank'));
    expect(objectTypesOf('dish')).toBeNull();
    // Every kind is still reached: a tile, or a type behind one.
    const reached = OBJECT_TABS.flatMap((tab) =>
      objectKindsListed(tab, []).flatMap((kind) => objectTypesOf(kind) ?? [kind]),
    );
    expect(new Set(reached).size).toBe(OBJECT_KINDS.length);
  });

  it('the Water tank tile placed last comes first, once', () => {
    const roof = objectKindsListed('roof', ['water_tank', 'dish']);
    expect(roof.slice(0, 2)).toEqual(['water_tank', 'dish']);
    expect(roof.filter((kind) => kind === 'water_tank')).toHaveLength(1);
    expect(objectTileOf('water_tank_rcc')).toBe('water_tank');
    expect(objectTileOf('dish')).toBe('dish');
    // A kind of another tab placed last stays in its own tab.
    expect(objectKindsListed('ground', ['water_tank'])[0]).not.toBe('water_tank');
  });

  it.each([
    [1.5, 'water_tank'],
    [2.1, 'water_tank_rcc'],
    [3, 'water_tank_stand'],
  ] as const)('a found tank %s m tall is the type whose model stands nearest: %s', (m, kind) => {
    expect(objectTypeByHeight('water_tank', m)).toBe(kind);
  });

  it('a kind with no types keeps its kind whatever its height', () => {
    expect(objectTypeByHeight('dish', 3)).toBe('dish');
  });

  it('a tree lets some light through; a tank stops it all', () => {
    expect(OBJECT_KIND_FACTS.tree.shade.some((box) => box.opacity < 1)).toBe(true);
    expect(OBJECT_KIND_FACTS.water_tank.shade.every((box) => box.opacity === 1)).toBe(true);
  });

  it('a stair or a lift room is the Roof step’s; a tank, a dish and an AC unit can move', () => {
    expect(OBJECT_KIND_FACTS.stair_room.inRoofStep).toBe(true);
    expect(OBJECT_KIND_FACTS.lift_room.inRoofStep).toBe(true);
    expect(OBJECT_KIND_FACTS.water_tank.inRoofStep).toBeUndefined();
    for (const kind of ['water_tank', 'dish', 'ac_unit'] as const)
      expect(OBJECT_KIND_FACTS[kind].canMove).toBe(true);
    expect(OBJECT_KIND_FACTS.tree.canMove).toBe(false);
  });
});

describe('a stored thing', () => {
  it('a kind this studio does not know reads as a plain box', () => {
    expect(objectKindOf('rocket_pad')).toBe('other_box');
    expect(objectKindOf('tree')).toBe('tree');
  });

  it('its switches and gap are the kind’s until someone sets them', () => {
    expect(objectSwitchOf(tank(), 'castsShadow')).toBe(true);
    expect(
      objectSwitchOf(tank({ castsShadow: { on: false, setBy: 'person' } }), 'castsShadow'),
    ).toBe(false);
    expect(objectKeepClearOf(tank())).toBe(0.5);
    expect(objectKeepClearOf(tank({ keepClear: { metres: 1.2, setBy: 'person' } }))).toBe(1.2);
  });

  it('a switch a person turned off is kept for the Result step; the system’s and an on are not', () => {
    const off = objectsTurnedOff([
      tank({ id: 'a', castsShadow: { on: false, setBy: 'person' } }),
      tank({ id: 'b', castsShadow: { on: false, setBy: 'system' } }),
      tank({ id: 'c', blocksPanels: { on: true, setBy: 'person' } }),
      tank({ id: 'd', kind: 'skylight', castsShadow: { on: false, setBy: 'person' } }),
    ]);
    expect(off).toEqual([{ id: 'a', kind: 'water_tank', switch: 'castsShadow' }]);
  });

  it('is kept to the centimetre on the wire, its tiers kept', () => {
    const kept = objectToCentimetre(
      tank({
        outline: [
          { east: 0.004, north: 0 },
          { east: 3.333, north: 0 },
          { east: 0, north: 4.446 },
        ],
      }),
    );
    expect(kept.at).toEqual({ east: 1.23, north: -2.35 });
    expect(kept.height).toEqual({ metres: 1.54, setBy: 'system', tier: 'derived' });
    expect(kept.outline).toEqual([
      { east: 0, north: 0 },
      { east: 3.33, north: 0 },
      { east: 0, north: 4.45 },
    ]);
  });

  it.each([
    [
      'the longest kind at the far corner of the reach',
      'transmission_tower',
      -(GROUND_REACH_M - 0.3),
      -(GROUND_REACH_M - 0.3),
    ],
    ['a neighbour just off the pin', 'neighbour', -100.26, 0.24],
  ] as const)('a found key fits its cap: %s', (_where, kind, east, north) => {
    const key = foundKeyOf(kind, { east, north });
    expect(key.length).toBeLessThanOrEqual(OBJECT_FOUND_KEY_MAX);
    expect(key).toMatch(/^[a-z0-9:._-]+$/);
  });

  it('a found key is the same for the same place to half a metre', () => {
    expect(foundKeyOf('tree', { east: 12.4, north: -3.1 })).toBe(
      foundKeyOf('tree', { east: 12.6, north: -2.9 }),
    );
    expect(foundKeyOf('tree', { east: 12.4, north: -3.1 })).not.toBe(
      foundKeyOf('tree', { east: 13.4, north: -3.1 }),
    );
  });
});

describe('the kinds round in plan (the flat top view)', () => {
  it.each([
    ['a tree', 'tree', true],
    ['a round plastic tank', 'water_tank', true],
    ['a plain round', 'other_round', true],
    ['a tank on a square stand', 'water_tank_stand', false],
    ['an AC unit', 'ac_unit', false],
    ['a plain box', 'other_box', false],
    ['a neighbour', 'neighbour', false],
  ] as const)('%s: %s', (_, kind, round) => {
    expect(objectRoundInPlan(kind)).toBe(round);
  });
});
