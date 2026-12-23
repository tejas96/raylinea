import { OBJECTS_STEP_START, type ObjectsStepState } from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { objectsEnterOf } from '../../src/react/objects-keys';
import type { ObjectPicked, ObjectsMoves } from '../../src/react/objects-screen-view';

/** What Enter does in the Objects step (chunk 6): the main act of what is in hand. */
const moves = new Proxy({} as ObjectsMoves, { get: (_, name) => name });
const found = (roofPart: boolean) => ({ found: true, roofPart }) as ObjectPicked;
const placed = { found: false, roofPart: false } as ObjectPicked;
const screen = (
  state: Partial<ObjectsStepState>,
  more: { picked?: ObjectPicked | null; previewCount?: number; aimed?: boolean } = {},
) => ({
  state: { ...OBJECTS_STEP_START, ...state },
  picked: more.picked ?? null,
  previewCount: more.previewCount ?? 0,
  aimed: more.aimed ?? false,
  moves,
});

describe('objectsEnterOf', () => {
  it.each([
    ['Rows open: Place the copies', screen({ panel: 'rows' }, { picked: placed }), 'placeRows'],
    [
      'Mirror’s copy shown: Place it',
      screen({ job: { kind: 'mirror' } }, { previewCount: 1 }),
      'placePreview',
    ],
    ['Mirror still waits for its tap: nothing', screen({ job: { kind: 'mirror' } }), null],
    [
      'Best spot’s copy shown: Move it here',
      screen({ job: { kind: 'best' } }, { previewCount: 1 }),
      'placePreview',
    ],
    [
      'a kind waits, its copy on the model: Place it',
      screen({ job: { kind: 'placing', what: 'dish' } }, { aimed: true }),
      'placeHere',
    ],
    [
      'a kind waits, no copy yet: nothing',
      screen({ job: { kind: 'placing', what: 'dish' } }),
      null,
    ],
    [
      'a found thing picked: Keep',
      screen({ picked: { kind: 'found', key: 'k' } }, { picked: found(false) }),
      'keepFound',
    ],
    [
      'a found stair room picked: Go to Roof',
      screen({ picked: { kind: 'found', key: 'k' } }, { picked: found(true) }),
      'toRoof',
    ],
    [
      'a placed thing picked: nothing to keep',
      screen({ picked: { kind: 'placed', id: 'p' } }, { picked: placed }),
      null,
    ],
    ['its sheet open: the sheet’s own', screen({ panel: 'sheet' }, { picked: found(false) }), null],
    ['nothing in hand: nothing', screen({}), null],
  ] as const)('%s', (_case, on, act) => {
    expect(objectsEnterOf(on, true)).toBe(act);
  });

  it('a reader’s Enter does nothing', () => {
    expect(objectsEnterOf(screen({ panel: 'rows' }), false)).toBeNull();
  });
});
