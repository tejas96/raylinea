import { describe, expect, it } from 'vitest';
import type { StudioDocument } from '../../src/studio/document';
import { truePlaceByOf } from '../../src/studio/true-place';
import { box, designOf, roofOf } from './roof-meet-support';

/**
 * Whose a roof's straight-down place is: the system's or the person's. An old
 * design has no record: a roof with no shift of its own on any picture reads as the system's.
 */
const A = roofOf('a', box(0, 0, 8, 6));
const B = roofOf('b', box(10, 0, 8, 6));

describe('truePlaceByOf', () => {
  it.each([
    ['an old design, no shift anywhere: the system’s', designOf(A, B), 'a', 'system'],
    [
      'an old design, a shift of its own on a picture: the person’s',
      { ...designOf(A, B), shiftBy: { straight_down: { a: { east: 1, north: 0 } } } },
      'a',
      'person',
    ],
    [
      'an old design, another roof shifted: this one stays the system’s',
      { ...designOf(A, B), shiftBy: { straight_down: { a: { east: 1, north: 0 } } } },
      'b',
      'system',
    ],
    [
      'a design that records it: as recorded',
      { ...designOf(A, B), truePlaceBy: { a: 'person', b: 'system' } },
      'a',
      'person',
    ],
    [
      'recorded for another roof only: this one reads as an old design',
      { ...designOf(A, B), truePlaceBy: { b: 'person' } },
      'a',
      'system',
    ],
  ] as const)('%s', (_why, design, id, by) => {
    expect(truePlaceByOf(design as StudioDocument, id)).toBe(by);
  });
});
