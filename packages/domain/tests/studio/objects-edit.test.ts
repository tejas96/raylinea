import { describe, expect, it } from 'vitest';
import { EMPTY_STUDIO_DOCUMENT } from '../../src/studio/document';
import {
  objectLocked,
  objectMoved,
  objectNumberReset,
  objectOfKind,
  objectSized,
  objectSwitched,
  objectsAdded,
  objectsOf,
  objectsRemoved,
  objectsSettled,
  objectTurned,
  objectTyped,
} from '../../src/studio/objects-edit';
import { OBJECT_KIND_FACTS, OBJECTS_MAX, OBJECTS_SETTLED_MAX } from '../../src/studio/site-objects';

/** The Objects step's changes to the document: each one change, one Undo step. */
const tank = objectOfKind('t1', 'water_tank', { at: { east: 1, north: 2 }, on: 'roof-a' });
const withTank = objectsAdded(EMPTY_STUDIO_DOCUMENT, [tank]);
if (withTank === null) throw new Error('a tank fits');

describe('the Objects step’s changes', () => {
  it('a placed thing takes its kind’s usual size, set by the system and assumed', () => {
    expect(tank.width).toEqual({
      metres: OBJECT_KIND_FACTS.water_tank.size.width,
      setBy: 'system',
      tier: 'assumed',
    });
    expect(tank.on).toBe('roof-a');
    expect(objectOfKind('g', 'tree', { at: { east: 0, north: 0 }, on: null })).not.toHaveProperty(
      'on',
    );
  });

  it('refuses the thing past the cap', () => {
    const full = Array.from({ length: OBJECTS_MAX }, (_, i) =>
      objectOfKind(`t${i}`, 'vent_pipe', { at: { east: 0, north: 0 }, on: null }),
    );
    const at = objectsAdded(EMPTY_STUDIO_DOCUMENT, full);
    expect(at?.objects).toHaveLength(OBJECTS_MAX);
    expect(at === null ? null : objectsAdded(at, [tank])).toBeNull();
  });

  it('moves a thing off its roof onto the ground, and back', () => {
    const off = objectMoved(withTank, 't1', { at: { east: 9, north: 9 }, on: null });
    expect(off.objects?.[0]).not.toHaveProperty('on');
    expect(
      objectMoved(off, 't1', { at: { east: 1, north: 1 }, on: 'roof-b' }).objects?.[0]?.on,
    ).toBe('roof-b');
  });

  it('a size a person sets is theirs, held to its ends; a round thing keeps one width', () => {
    const set = objectSized(withTank, 't1', 'height', 500);
    expect(set.objects?.[0]?.height).toEqual({ metres: 150, setBy: 'person' });
    const round = objectsAdded(EMPTY_STUDIO_DOCUMENT, [
      objectOfKind('r', 'other_round', { at: { east: 0, north: 0 }, on: null }),
    ]);
    const wide = round === null ? null : objectSized(round, 'r', 'width', 2);
    expect(wide?.objects?.[0]?.depth.metres).toBe(2);
  });

  it('a reset hands a number back to the kind, or to the scan’s value', () => {
    const set = objectSized(withTank, 't1', 'height', 3);
    expect(objectNumberReset(set, 't1', 'height', null).objects?.[0]?.height.setBy).toBe('system');
    const scan = { metres: 1.8, setBy: 'system' as const, tier: 'derived' as const };
    expect(objectNumberReset(set, 't1', 'height', scan).objects?.[0]?.height).toEqual(scan);
    const gap = objectSized(withTank, 't1', 'keepClear', 1);
    expect(objectNumberReset(gap, 't1', 'keepClear', null).objects?.[0]).not.toHaveProperty(
      'keepClear',
    );
  });

  it('a switch is kept with who set it', () => {
    expect(objectSwitched(withTank, 't1', 'castsShadow', false).objects?.[0]?.castsShadow).toEqual({
      on: false,
      setBy: 'person',
    });
  });

  it('turns stay in (-180, 180]', () => {
    expect(objectTurned(withTank, 't1', 270).objects?.[0]?.turnDeg).toBe(-90);
    expect(objectTurned(withTank, 't1', -180).objects?.[0]?.turnDeg).toBe(180);
  });

  it('removes things, and changes nothing for an id it does not hold', () => {
    expect(objectsRemoved(withTank, ['t1']).objects).toEqual([]);
    expect(objectSized(withTank, 'nope', 'height', 2)).toBe(withTank);
  });

  it('remembers each answered find once, the newest past the cap', () => {
    const once = objectsSettled(objectsSettled(withTank, ['a', 'b']), ['b', 'c']);
    expect(once.objectsSettled).toEqual(['a', 'b', 'c']);
    const many = Array.from({ length: OBJECTS_SETTLED_MAX + 5 }, (_, i) => `k${i}`);
    expect(objectsSettled(withTank, many).objectsSettled?.at(-1)).toBe(
      `k${OBJECTS_SETTLED_MAX + 4}`,
    );
  });
});

describe('Stands on: a water tank as another of its types (owner 2026-12-05)', () => {
  const only = (doc: ReturnType<typeof objectTyped>) => objectsOf(doc)[0];

  it('the model changes where it stands; a size still the kind’s takes the new type’s', () => {
    const doc = objectTyped(withTank, 't1', 'water_tank_stand');
    const stand = OBJECT_KIND_FACTS.water_tank_stand.size;
    expect(only(doc)?.kind).toBe('water_tank_stand');
    expect(only(doc)?.at).toEqual(tank.at);
    expect(only(doc)?.on).toBe('roof-a');
    expect(only(doc)?.height.metres).toBe(stand.height);
    expect(only(doc)?.width.metres).toBe(stand.width);
  });

  it('a size a person set, or the scan measured, stays', () => {
    const sized = objectSized(withTank, 't1', 'height', 2.6);
    expect(only(objectTyped(sized, 't1', 'water_tank_rcc'))?.height.metres).toBe(2.6);
    const scanned = objectsAdded(EMPTY_STUDIO_DOCUMENT, [
      { ...tank, width: { metres: 1.4, setBy: 'system', tier: 'derived' } },
    ]);
    if (scanned === null) throw new Error('a tank fits');
    expect(only(objectTyped(scanned, 't1', 'water_tank_rcc'))?.width.metres).toBe(1.4);
  });

  it('the same type, a kind that is not one of its types, or no such thing changes nothing', () => {
    expect(objectTyped(withTank, 't1', 'water_tank')).toBe(withTank);
    expect(objectTyped(withTank, 't1', 'dish')).toBe(withTank);
    expect(objectTyped(withTank, 'nope', 'water_tank_stand')).toBe(withTank);
  });

  it('a lock is kept on the thing, and taken off leaves no field behind', () => {
    const locked = objectLocked(withTank, 't1', true);
    expect(objectsOf(locked)[0]?.locked).toBe(true);
    const free = objectLocked(locked, 't1', false);
    expect(objectsOf(free)[0]).not.toHaveProperty('locked');
    expect(objectLocked(withTank, 'nobody', true)).toBe(withTank);
  });
});
