import { describe, expect, it } from 'vitest';
import type { StudioDocument } from '../../src/studio/document';
import type { History } from '../../src/studio/history';
import { roofOn, roofsOn } from '../../src/studio/picture-places';
import { sureShiftOf } from '../../src/studio/site-scan-fit';
import {
  historyWithPlacesKept,
  historyWithTruePlaces,
  truePlaceByOf,
  truePlacesGivenBack,
  truePlacesMoved,
} from '../../src/studio/true-place';
import { box, designOf, roofOf } from './roof-meet-support';

/**
 * The system's place: on a sure fit the system sets a roof's
 * straight-down place onto the scan — never its place on the picture it was traced on, never a
 * place a person set — as a system value, not an Undo step. A person's whole move of the
 * straight-down place makes it theirs.
 */
const A = roofOf('a', box(0, 0, 8, 6));
const B = roofOf('b', box(20, 0, 8, 6));
const onSky = (...roofs: Parameters<typeof designOf>): StudioDocument => ({
  ...designOf(...roofs),
  picture: 'sky',
  linesOf: 'sky',
});
const historyOf = (
  present: StudioDocument,
  past: StudioDocument[] = [],
): History<StudioDocument> => ({
  past,
  present,
  future: [],
});
const SHIFT = { east: 3, north: 2 };
const placed = (design: StudioDocument) =>
  historyWithTruePlaces(historyOf(design), [{ roofs: ['a'], by: SHIFT }]).present;
const firstCorner = (design: StudioDocument, id: string, place: 'sky' | 'straight_down') => {
  const roof = design.roofs.find((one) => one.id === id);
  return roof === undefined ? undefined : roofOn(design, roof, place).corners[0];
};

describe('the system sets the straight-down place on a sure fit', () => {
  it('a roof traced on the sky picture: its straight-down place moves, its sky place stays', () => {
    const design = placed(onSky(A, B));
    expect(firstCorner(design, 'a', 'straight_down')).toEqual({ east: 3, north: 2 });
    expect(firstCorner(design, 'a', 'sky')).toEqual({ east: 0, north: 0 });
    expect(design.roofs).toEqual(onSky(A, B).roofs);
    expect(truePlaceByOf(design, 'a')).toBe('system');
    expect(design.truePlaceBy).toEqual({ a: 'system' });
  });

  it('with the straight-down picture shown: the roof moves on screen, its sky place stays', () => {
    const shown: StudioDocument = {
      ...designOf(A, B),
      picture: 'sky',
      linesOf: 'straight_down',
      shiftBy: { sky: {} },
    };
    const design = placed(shown);
    expect(design.roofs[0]?.corners[0]).toEqual({ east: 3, north: 2 });
    expect(firstCorner(design, 'a', 'sky')).toEqual({ east: 0, north: 0 });
    expect(design.linesOf).toBe('straight_down');
  });

  it.each([
    ['a place the person set', { ...onSky(A, B), truePlaceBy: { a: 'person' as const } }],
    [
      'an old design with the roof moved by hand on a picture',
      { ...onSky(A, B), shiftBy: { straight_down: { a: { east: 1, north: 0 } } } },
    ],
  ])('%s is never moved', (_why, design) => {
    const history = historyOf(design);
    expect(historyWithTruePlaces(history, [{ roofs: ['a'], by: SHIFT }])).toBe(history);
  });

  it('nothing to move: the same history, so nothing is saved', () => {
    const history = historyOf(onSky(A, B));
    expect(historyWithTruePlaces(history, [])).toBe(history);
    expect(historyWithTruePlaces(history, [{ roofs: ['a'], by: { east: 0, north: 0 } }])).toBe(
      history,
    );
  });

  it('a state before with the roof at the same straight-down place takes the place too: Undo never takes it back', () => {
    const before = onSky(A);
    const now = { ...onSky(A, B) };
    const next = historyWithTruePlaces(historyOf(now, [before]), [{ roofs: ['a'], by: SHIFT }]);
    expect(firstCorner(next.past[0] as StudioDocument, 'a', 'straight_down')).toEqual({
      east: 3,
      north: 2,
    });
  });

  it('a state where the roof stood elsewhere keeps its own place', () => {
    const elsewhere = onSky(roofOf('a', box(5, 5, 8, 6)));
    const next = historyWithTruePlaces(historyOf(onSky(A), [elsewhere]), [
      { roofs: ['a'], by: SHIFT },
    ]);
    expect(next.past[0]).toBe(elsewhere);
  });
});

describe('a person’s whole move of the straight-down place makes it theirs', () => {
  const down: StudioDocument = {
    ...designOf(A, B),
    picture: 'sky',
    linesOf: 'straight_down',
    shiftBy: { sky: {} },
    truePlaceBy: { a: 'system' },
  };
  const moved = (design: StudioDocument, id: string, by: { east: number; north: number }) => ({
    ...design,
    roofs: design.roofs.map((roof) =>
      roof.id === id
        ? {
            ...roof,
            corners: roof.corners.map((c) => ({
              east: c.east + by.east,
              north: c.north + by.north,
            })),
          }
        : roof,
    ),
  });
  const changed = (before: StudioDocument, after: StudioDocument) =>
    historyWithPlacesKept(historyOf(before), { past: [before], present: after, future: [] })
      .present;

  it('a drag on the straight-down picture: the person’s', () => {
    expect(truePlaceByOf(changed(down, moved(down, 'a', { east: 1, north: 0 })), 'a')).toBe(
      'person',
    );
  });

  it('a move on the sky picture leaves the straight-down place, and whose it is', () => {
    const sky: StudioDocument = {
      ...onSky(A, B),
      shiftBy: { straight_down: { a: { east: 3, north: 2 } } },
      truePlaceBy: { a: 'system' },
    };
    const after = changed(sky, moved(sky, 'a', { east: 1, north: 0 }));
    expect(truePlaceByOf(after, 'a')).toBe('system');
    expect(roofsOn(after, 'straight_down')[0]?.corners[0]).toEqual({ east: 3, north: 2 });
  });

  it('a reshape is not a move: still the system’s', () => {
    const reshaped = {
      ...down,
      roofs: down.roofs.map((roof) =>
        roof.id === 'a'
          ? {
              ...roof,
              corners: roof.corners.map((c, i) => (i === 1 ? { ...c, east: c.east + 1 } : c)),
            }
          : roof,
      ),
    };
    expect(truePlaceByOf(changed(down, reshaped), 'a')).toBe('system');
  });

  it('Undo hands back the state as saved: nothing is marked', () => {
    const after = moved(down, 'a', { east: 1, north: 0 });
    const undone = historyWithPlacesKept(
      { past: [down], present: after, future: [] },
      { past: [], present: down, future: [after] },
    );
    expect(undone.present).toBe(down);
  });
});

describe('a sure fit (M4): a clear read, within 5 m, 90 % or more of the building on the scan', () => {
  const read = (clear: boolean) =>
    ({ kind: 'roof', heightM: 9, slopeDeg: 0, facingDeg: null, clear }) as const;
  const fitWith = (over: object = {}) => ({
    shift: SHIFT,
    beyondReach: false,
    cover: 0.95,
    reads: { a: read(true) },
    ranges: {},
    ...over,
  });
  it.each([
    ['clear, near, 95 %', fitWith(), SHIFT],
    ['90 % exactly', fitWith({ cover: 0.9 }), SHIFT],
    ['89 %: not sure', fitWith({ cover: 0.89 }), null],
    ['an unclear read', fitWith({ reads: { a: read(false) } }), null],
    ['no scan roof under it', fitWith({ reads: { a: { kind: 'no_building' } } }), null],
    ['no read at all', fitWith({ reads: {} }), null],
    ['past the reach', fitWith({ shift: null, beyondReach: true }), null],
    ['already on the scan: nothing to move', fitWith({ shift: null }), null],
  ] as const)('%s', (_why, one, shift) => {
    expect(sureShiftOf(one, ['a'])).toEqual(shift);
  });
});

describe('a move in LiDAR writes the straight-down place alone (B3, M3)', () => {
  const by = { east: 1.4, north: 0 };
  const there = (design: StudioDocument) =>
    roofsOn(design, 'straight_down').map((roof) =>
      roof.id === 'a'
        ? {
            ...roof,
            corners: roof.corners.map((c) => ({ east: c.east + by.east, north: c.north })),
          }
        : roof,
    );
  it('the sky picture shown: its places stay, the straight-down place moves, and it is the person’s', () => {
    const sky = onSky(A, B);
    const after = truePlacesMoved(sky, there(sky));
    expect(after.roofs).toEqual(sky.roofs);
    expect(after.linesOf).toBe('sky');
    expect(firstCorner(after, 'a', 'straight_down')).toEqual({ east: 1.4, north: 0 });
    expect(truePlaceByOf(after, 'a')).toBe('person');
    expect(truePlaceByOf(after, 'b')).toBe('system');
  });

  it('the straight-down picture shown: the roof moves on screen, its sky place stays', () => {
    const down: StudioDocument = {
      ...designOf(A, B),
      picture: 'sky',
      linesOf: 'straight_down',
      shiftBy: { sky: {} },
    };
    const after = truePlacesMoved(down, there(down));
    expect(after.roofs[0]?.corners[0]).toEqual({ east: 1.4, north: 0 });
    expect(firstCorner(after, 'a', 'sky')).toEqual({ east: 0, north: 0 });
  });

  it('nothing moved: the same design', () => {
    const sky = onSky(A, B);
    expect(truePlacesMoved(sky, roofsOn(sky, 'straight_down'))).toBe(sky);
  });
});

describe('Back to automatic hands the place back to the system (M9)', () => {
  it('a person’s place becomes the system’s, and nothing moves yet', () => {
    const mine = { ...onSky(A, B), truePlaceBy: { a: 'person' as const, b: 'person' as const } };
    const back = truePlacesGivenBack(mine, ['a']);
    expect(back.truePlaceBy).toEqual({ a: 'system', b: 'person' });
    expect(back.roofs).toBe(mine.roofs);
  });

  it('already the system’s: the same design', () => {
    const design = onSky(A, B);
    expect(truePlacesGivenBack(design, ['a'])).toBe(design);
  });
});

describe('the record keeps only roofs that stand (review #5)', () => {
  it('a deleted roof’s entry goes with the next write', () => {
    const design = {
      ...onSky(A, B),
      truePlaceBy: { gone: 'person' as const, b: 'person' as const },
    };
    expect(truePlacesGivenBack(design, ['b']).truePlaceBy).toEqual({ b: 'system' });
    const placed = historyWithTruePlaces(historyOf(design), [{ roofs: ['a'], by: SHIFT }]).present;
    expect(Object.keys(placed.truePlaceBy ?? {}).sort()).toEqual(['a', 'b']);
  });
});
