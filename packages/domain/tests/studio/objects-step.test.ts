import { describe, expect, it } from 'vitest';
import { focusOf } from '../../src/studio/focus';
import type { FocusFacts } from '../../src/studio/focus-parts';
import { OBJECTS_STEP_START, objectsStepAfter } from '../../src/studio/objects-step';
import { stepRail } from '../../src/studio/steps';

/** The Objects step's own state, its place on the rail and its tools. */
const placing = objectsStepAfter(OBJECTS_STEP_START, { type: 'pick_kind', kind: 'water_tank' });

describe('objectsStepAfter', () => {
  it('a kind picked closes the list and waits for the tap that places it', () => {
    const open = objectsStepAfter(OBJECTS_STEP_START, { type: 'open_kinds' });
    const picked = objectsStepAfter(open, { type: 'pick_kind', kind: 'water_tank' });
    expect(picked.panel).toBeNull();
    expect(picked.job).toEqual({ kind: 'placing', what: 'water_tank' });
  });

  it('the + list asks a water tank’s type, goes back, and forgets the question once closed', () => {
    const open = objectsStepAfter(OBJECTS_STEP_START, { type: 'open_kinds' });
    const asking = objectsStepAfter(open, { type: 'open_types', kind: 'water_tank' });
    expect(asking.types).toBe('water_tank');
    expect(asking.panel).toBe('kinds');
    expect(objectsStepAfter(asking, { type: 'open_types', kind: null }).types).toBeNull();
    expect(objectsStepAfter(asking, { type: 'tab', tab: 'near' }).types).toBeNull();
    expect(objectsStepAfter(asking, { type: 'close_panel' }).types).toBeNull();
    expect(objectsStepAfter(asking, { type: 'open_list' }).types).toBeNull();
    const placing = objectsStepAfter(asking, { type: 'pick_kind', kind: 'water_tank_stand' });
    expect(placing.types).toBeNull();
    expect(placing.job).toEqual({ kind: 'placing', what: 'water_tank_stand' });
    expect(objectsStepAfter(open, { type: 'open_kinds' }).types).toBeNull();
    // With the list shut there is nothing to ask in.
    expect(objectsStepAfter(OBJECTS_STEP_START, { type: 'open_types', kind: 'water_tank' })).toBe(
      OBJECTS_STEP_START,
    );
  });

  it('a tank of any type is kept last used as the one Water tank tile, so a dish keeps its place', () => {
    let state = placing;
    for (const [id, kind] of [
      ['a', 'dish'],
      ['b', 'water_tank_stand'],
      ['c', 'water_tank_rcc'],
      ['d', 'water_tank'],
    ] as const) {
      state = objectsStepAfter(state, { type: 'placed', id, kind });
    }
    expect(state.recent).toEqual(['water_tank', 'dish']);
  });

  it('a thing placed is picked, and its kind comes first in the list, three at most', () => {
    let state = placing;
    for (const [id, kind] of [
      ['a', 'dish'],
      ['b', 'ac_unit'],
      ['c', 'chimney'],
      ['d', 'dish'],
    ] as const) {
      state = objectsStepAfter(state, { type: 'placed', id, kind });
    }
    expect(state.picked).toEqual({ kind: 'placed', id: 'd' });
    expect(state.recent).toEqual(['dish', 'chimney', 'ac_unit']);
    expect(state.job).toBeNull();
  });

  it('Change kind keeps the found thing being checked; + alone lets it go', () => {
    const checking = objectsStepAfter(
      objectsStepAfter(OBJECTS_STEP_START, { type: 'check', at: 0 }),
      { type: 'pick', pick: { kind: 'found', key: 'tree:1:1' } },
    );
    expect(objectsStepAfter(checking, { type: 'open_kinds', change: true }).picked).toEqual(
      checking.picked,
    );
    expect(objectsStepAfter(checking, { type: 'open_kinds' }).picked).toBeNull();
  });

  it('the sheet, Rows, Mirror and Best spot open only for a thing on the design', () => {
    const found = objectsStepAfter(OBJECTS_STEP_START, {
      type: 'pick',
      pick: { kind: 'found', key: 'k' },
    });
    expect(objectsStepAfter(found, { type: 'open_sheet' }).panel).toBeNull();
    expect(objectsStepAfter(found, { type: 'start', job: 'mirror' }).job).toBeNull();
    const placed = objectsStepAfter(OBJECTS_STEP_START, {
      type: 'pick',
      pick: { kind: 'placed', id: 'a' },
    });
    expect(objectsStepAfter(placed, { type: 'open_sheet' }).panel).toBe('sheet');
    // Settings is the POC's second sheet: a placed thing's alone, as Size is.
    expect(objectsStepAfter(found, { type: 'open_settings' }).panel).toBeNull();
    expect(objectsStepAfter(placed, { type: 'open_settings' }).panel).toBe('settings');
    expect(objectsStepAfter(placed, { type: 'start', job: 'best' }).job).toEqual({ kind: 'best' });
  });

  it('a tap on a length opens its box and keeps the copy waiting; closing it forgets the side', () => {
    const typing = objectsStepAfter(placing, { type: 'open_length', side: 2, metres: 1.5 });
    expect(typing.panel).toBe('length');
    expect(typing.length).toEqual({ side: 2, metres: 1.5 });
    expect(typing.job).toEqual(placing.job);
    const closed = objectsStepAfter(typing, { type: 'close_panel' });
    expect(closed.panel).toBeNull();
    expect(closed.length).toBeNull();
    expect(closed.job).toEqual(placing.job);
  });

  it('leaving keeps the tab, the last used kinds and the Found note said once', () => {
    const seen = objectsStepAfter(objectsStepAfter(placing, { type: 'tab', tab: 'ground' }), {
      type: 'found_seen',
    });
    const left = objectsStepAfter(seen, { type: 'reset' });
    expect(left).toEqual({ ...OBJECTS_STEP_START, tab: 'ground', foundSeen: true });
  });
});

describe('the step rail and its tools', () => {
  it.each([
    [false, 'objects', 'roof'],
    [true, 'roof', 'roof'],
    [true, 'objects', 'objects'],
  ] as const)('a roof closed: %s, the %s step asked for: %s in hand', (closed, asked, here) => {
    expect(stepRail(closed, asked).find((place) => place.here)?.step).toBe(here);
  });

  const facts: FocusFacts = {
    job: 'looking',
    view: '3d',
    phone: false,
    canEdit: true,
    hasRoof: true,
    slots: { undo: true, redo: true },
    lidar: false,
    sunOpen: false,
    sunHeld: false,
    lidarFoot: false,
    road: 'closed',
    saveAsks: false,
  };

  it('the Objects step keeps only its own tools: no pencil, Roofs, magnet, LiDAR or Road view', () => {
    const parts = focusOf({ ...facts, step: 'objects' });
    for (const part of ['pencil', 'roofs', 'magnet', 'lidar', 'road', 'pictureChip'] as const) {
      expect([part, parts[part]]).toEqual([part, 'hidden']);
    }
    expect(parts.sun).toBe('shown');
    expect(parts.zoom).toBe('shown');
    expect(parts.undo).toBe('shown');
  });

  it('the roofs’ edge lengths show in the Objects step only on a person’s ask (Dims)', () => {
    expect(focusOf({ ...facts, step: 'objects' }).lengthLabels).toBe('hidden');
    expect(focusOf({ ...facts, step: 'objects', objectsLengths: true }).lengthLabels).toBe('read');
    expect(focusOf({ ...facts, step: 'objects', objectsLengths: true }).otherHandles).toBe(
      'hidden',
    );
  });

  it('the Roof step keeps its own', () => {
    expect(focusOf({ ...facts, step: 'roof' }).lidar).toBe('shown');
  });

  it('Hide lets go of what is picked and in hand; a thing picked from the list shows them again', () => {
    const picked = objectsStepAfter(OBJECTS_STEP_START, {
      type: 'pick',
      pick: { kind: 'placed', id: 'a' },
    });
    const hidden = objectsStepAfter(picked, { type: 'toggle_hidden' });
    expect(hidden).toMatchObject({ hidden: true, picked: null, job: null, panel: null });
    expect(objectsStepAfter(hidden, { type: 'toggle_hidden' }).hidden).toBe(false);
    const again = objectsStepAfter(hidden, { type: 'pick', pick: { kind: 'placed', id: 'a' } });
    expect(again.hidden).toBe(false);
    expect(objectsStepAfter(hidden, { type: 'pick_kind', kind: 'dish' }).hidden).toBe(false);
  });

  it('the edge lengths stay as set when the step is left and opened again', () => {
    const on = objectsStepAfter(OBJECTS_STEP_START, { type: 'toggle_lengths' });
    expect(on.lengths).toBe(true);
    expect(objectsStepAfter(on, { type: 'reset' }).lengths).toBe(true);
    expect(objectsStepAfter(on, { type: 'toggle_lengths' }).lengths).toBe(false);
  });

  it.each([
    ['the first tap is one point', 1, [{ east: 1, north: 1, upM: 1 }]],
    [
      'the second is the length, each point at its height',
      2,
      [
        { east: 1, north: 1, upM: 1 },
        { east: 2, north: 2, upM: 2 },
      ],
    ],
    ['a third starts a new length', 3, [{ east: 3, north: 3, upM: 3 }]],
  ])('Measure: %s', (_name, taps, points) => {
    let state = objectsStepAfter(OBJECTS_STEP_START, { type: 'measure' });
    for (let n = 1; n <= taps; n += 1) {
      state = objectsStepAfter(state, { type: 'measure_at', at: { east: n, north: n, upM: n } });
    }
    expect(state.measure).toEqual(points);
    expect(objectsStepAfter(state, { type: 'stop' })).toMatchObject({ job: null, measure: [] });
  });

  it('a tap with no Measure running measures nothing', () => {
    const at = { east: 1, north: 1, upM: 0 };
    expect(objectsStepAfter(OBJECTS_STEP_START, { type: 'measure_at', at })).toBe(
      OBJECTS_STEP_START,
    );
  });
});
