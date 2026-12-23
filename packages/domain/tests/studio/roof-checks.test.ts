import { describe, expect, it } from 'vitest';
import type { Roof } from '../../src/studio/document';
import { roofListOf, roofListWithUnclear } from '../../src/studio/roof-list-build';
import { roofSheetRowsOf } from '../../src/studio/roof-sheet-build';
import { roofsWorked } from '../../src/studio/roof-worked';
import { box, designOf, FACTS, stairOn, TERRACE } from './roof-meet-support';
import { NORTH_OF_EQUATOR, SLIDE, sheetOf } from './roof-sheet-support';

/**
 * One rule for "to check" (A8: L6, X2, NS5): the Roofs list and a roof's sheet agree on
 * every roof, and each row says why in words — its checks.
 */
const SURE = {
  material: { type: 'rcc', setBy: 'person', confirmed: true },
  kind: { is: 'building', setBy: 'person' },
} as const satisfies Partial<Roof>;

const designs = {
  'a terrace whose material is a guess': designOf(TERRACE),
  'a terrace a person confirmed': designOf({ ...TERRACE, ...SURE }),
  'a confirmed stair room sticking out of its roof': designOf(
    { ...TERRACE, ...SURE },
    {
      ...stairOn(box(8, 2, 4, 3)),
      material: SURE.material,
      kind: { is: 'stair_room', setBy: 'person' },
    },
  ),
};

describe('the list and the sheet say the same', () => {
  it.each(Object.entries(designs))('%s', (_why, design) => {
    const list = roofListOf(
      design,
      FACTS,
      roofsWorked(design, FACTS, NORTH_OF_EQUATOR),
      NORTH_OF_EQUATOR,
    );
    for (const row of list.rows) {
      expect(row.waits).toBe(sheetOf(design, row.roof).waits);
      expect(row.waits).toBe(row.checks.length > 0);
    }
  });

  it('a row says why: a part sticking out is a check of what it is, a guessed material another', () => {
    const out = designs['a confirmed stair room sticking out of its roof'];
    const rows = roofListOf(
      out,
      FACTS,
      roofsWorked(out, FACTS, NORTH_OF_EQUATOR),
      NORTH_OF_EQUATOR,
    ).rows;
    expect(rows.find((row) => row.kind === 'stair_room')?.checks).toContain('kind');
    const guess = designs['a terrace whose material is a guess'];
    const [row] = roofListOf(
      guess,
      FACTS,
      roofsWorked(guess, FACTS, NORTH_OF_EQUATOR),
      NORTH_OF_EQUATOR,
    ).rows;
    expect(row?.checks).toContain('material');
  });
});

describe('a height map that reads a roof unclearly is a reason to check (FB)', () => {
  it('the list marks it, and the roof’s sheet waits with it', () => {
    const design = designs['a terrace a person confirmed'];
    const worked = roofsWorked(design, FACTS, NORTH_OF_EQUATOR);
    const list = roofListOf(design, FACTS, worked, NORTH_OF_EQUATOR);
    expect(list.waiting).toBe(0);
    const marked = roofListWithUnclear(list, design, new Set([design.roofs[0]?.id ?? '']));
    expect(marked.rows[0]?.checks).toEqual(['unclear']);
    expect(marked.waiting).toBe(1);
    const row = marked.rows[0];
    if (row === undefined) throw new Error('no row');
    expect(roofSheetRowsOf(design, 0, FACTS, worked, row, NORTH_OF_EQUATOR, SLIDE)?.waits).toBe(
      true,
    );
  });
});

describe('a height the person measured settles an unclear read (review #3)', () => {
  it('a roof the map reads unclearly, with a height a person typed, is not to check for it', () => {
    const typed = designOf({ ...TERRACE, ...SURE, height: { metres: 9.6, setBy: 'person' } });
    const worked = roofsWorked(typed, FACTS, NORTH_OF_EQUATOR);
    const list = roofListOf(typed, FACTS, worked, NORTH_OF_EQUATOR);
    const marked = roofListWithUnclear(list, typed, new Set([typed.roofs[0]?.id ?? '']));
    expect(marked.rows[0]?.checks).toEqual([]);
    expect(marked.waiting).toBe(0);
  });
});
