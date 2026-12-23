import { describe, expect, it } from 'vitest';
import type { Roof } from '../../src/studio/document';
import { roofCurvesOf } from '../../src/studio/roof-curves';
import { cornerAdded, cornerRemoved } from '../../src/studio/roof-edit';
import { roofMoved, roofToCentimetre, roofTurned } from '../../src/studio/roof-move';
import { reshaped } from '../../src/studio/roof-reshape';
import { drawingsAfterPinMove } from '../../src/studio/site-moved';
import { designOf, p, roofOf } from './roof-meet-support';

/**
 * A round side's mark, read before any studio writes it (the pencil plan's 4.4,
 * release 1): the corners stay the roof's shape; the mark rides along every change that keeps
 * them, and goes where they change under it.
 */

/** A roof with a half-round end: two straight sides, then eight sides on one circle. */
const ARC = Array.from({ length: 9 }, (_, i) => {
  const angle = -Math.PI / 2 + (Math.PI * i) / 8;
  return p(10 + 3 * Math.cos(angle), 3 + 3 * Math.sin(angle));
});
const ROUND_END: Roof = {
  ...roofOf('round', [p(0, 0), ...ARC, p(0, 6)]),
  curves: [{ from: 1, sides: 8 }],
};

describe('a round side’s mark, as a reader takes it', () => {
  it.each([
    ['a curve that fits the corners', [{ from: 1, sides: 8 }], [{ from: 1, sides: 8 }]],
    [
      'a curve past the last side, round to the first',
      [{ from: 8, sides: 4 }],
      [{ from: 8, sides: 4 }],
    ],
    ['a curve of three sides: too few', [{ from: 1, sides: 3 }], []],
    ['a curve starting past the corners', [{ from: 11, sides: 4 }], []],
    ['a curve of more sides than the roof', [{ from: 0, sides: 12 }], []],
    [
      'two curves over one side',
      [
        { from: 1, sides: 4 },
        { from: 4, sides: 4 },
      ],
      [],
    ],
    ['none', undefined, []],
  ])('%s', (_name, curves, read) => {
    expect(roofCurvesOf({ ...ROUND_END, curves })).toEqual(read);
  });
});

describe('the mark rides along', () => {
  it('a move, a turn, the centimetre and a moved pin keep it', () => {
    const document = designOf(ROUND_END);
    expect(roofMoved(document, 0, { east: 2, north: 1 }, null).document.roofs[0]?.curves).toEqual(
      ROUND_END.curves,
    );
    expect(roofTurned(document, 0, 30, false).document.roofs[0]?.curves).toEqual(ROUND_END.curves);
    expect(roofToCentimetre(ROUND_END).curves).toEqual(ROUND_END.curves);
    const moved = drawingsAfterPinMove(
      [document],
      { latitude: 16.85, longitude: 74.58 },
      { latitude: 16.85001, longitude: 74.58001 },
      false,
    );
    expect(moved.kind === 'done' ? moved.documents[0]?.roofs[0]?.curves : null).toEqual(
      ROUND_END.curves,
    );
  });

  it.each([
    ['a corner added before the curve: it moves on one', 0, [{ from: 2, sides: 8 }]],
    ['a corner added on the curve: it is no longer one curve', 3, []],
    ['a corner added after it', 9, [{ from: 1, sides: 8 }]],
  ])('%s', (_name, edge, curves) => {
    const added = cornerAdded(designOf(ROUND_END), 0, edge);
    expect(added.kind === 'done' ? added.document.roofs[0]?.curves : null).toEqual(curves);
  });

  it.each([
    ['a corner of the curve removed: it goes', 4, []],
    ['the corner the curve starts from removed: it goes', 1, []],
    ['a corner past it removed', 10, [{ from: 1, sides: 8 }]],
  ])('%s', (_name, corner, curves) => {
    const removed = cornerRemoved(designOf(ROUND_END), 0, corner);
    expect(removed.kind === 'done' ? removed.document.roofs[0]?.curves : null).toEqual(curves);
  });

  it('a new outline (a join, a cut) is new sides: the mark goes', () => {
    expect(reshaped(ROUND_END, [p(0, 0), p(13, 0), p(13, 6), p(0, 6)], [ROUND_END]).curves).toBe(
      undefined,
    );
  });
});
