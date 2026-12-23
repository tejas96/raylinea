import { describe, expect, it } from 'vitest';
import { roofsOverlap } from '../../src/studio/roof-shape';
import { COPY_GAP_M } from '../../src/studio/roof-step-copy';
import { box, designOf, p, SHED, stairOn, TERRACE } from './roof-meet-support';
import { run, saidOf } from './roof-step-support';

/**
 * Copy and Delete: each takes what stands on the roof with it, is one change
 * with Undo, and the line names the roof.
 */
describe('Copy and Delete, from a roof’s row', () => {
  const stair = stairOn(box(0, 0, 3, 3));
  const design = designOf(TERRACE, stair, SHED);

  it('Copy: the roof and what stands on it land beside it, cutting nothing, and the copy is picked', () => {
    const { state, document, commits } = run(
      [{ kind: 'copy_roof', roof: 0, ids: ['copy', 'copy-stair'] }],
      design,
    );
    expect(commits).toBe(1);
    expect(document.roofs.map((roof) => roof.id)).toEqual([
      'terrace',
      'stair',
      'shed',
      'copy',
      'copy-stair',
    ]);
    // East of the terrace stands the shed: the copy goes south, a gap clear of it.
    expect(document.roofs[3]?.corners[0]).toEqual(p(0, -(8 + COPY_GAP_M)));
    expect(document.roofs[4]).toMatchObject({ on: 'copy', kind: { is: 'stair_room' } });
    expect(state).toMatchObject({
      kind: 'idle',
      roof: 3,
      said: { kind: 'copied', roof: 3, of: { kind: 'roof', number: 1 } },
    });
  });

  it('a copy leaves the stairs where a person placed them: the copy holds none', () => {
    const placed = {
      ...stair,
      sides: [{}, { stairsAt: 1.5, stairsBy: 'person' as const }, {}, {}],
    };
    const { document } = run(
      [{ kind: 'copy_roof', roof: 0, ids: ['copy', 'copy-stair'] }],
      designOf(TERRACE, placed, SHED),
    );
    expect(document.roofs[1]?.sides?.[1]?.stairsAt).toBe(1.5);
    expect(document.roofs[4]?.sides?.some((side) => side.stairsAt !== undefined)).toBe(false);
  });

  it('a copy keeps what the roof is made of and whether it was confirmed', () => {
    const made = {
      ...TERRACE,
      material: { type: 'rcc', setBy: 'person', confirmed: true } as const,
    };
    const { document } = run([{ kind: 'copy_roof', roof: 0, ids: ['copy'] }], designOf(made));
    expect(document.roofs[1]?.material).toEqual(made.material);
    expect(document.roofs[1]?.corners[0]).toEqual(p(10 + COPY_GAP_M, 0));
  });

  it('a stair room copied lands clear of its roof, and its copy is its own roof, not one tied to a roof it no longer lies on', () => {
    const { document, state } = run([{ kind: 'copy_roof', roof: 1, ids: ['copy'] }], design);
    const copy = document.roofs[3];
    expect(copy?.id).toBe('copy');
    expect(copy).not.toHaveProperty('kind');
    expect(copy).not.toHaveProperty('on');
    expect(state).toMatchObject({ kind: 'idle', roof: 3 });
  });

  it('a copy whose stair room overhangs its roof clears every roof, its parts too (C14c)', () => {
    // The stair room sticks out north of the terrace; east of it, a roof stands just north.
    const over = stairOn(box(2, 7, 3, 3));
    const near = { ...SHED, id: 'near', corners: box(12, 8.5, 6, 4) };
    const { document } = run(
      [{ kind: 'copy_roof', roof: 0, ids: ['copy', 'copy-stair'] }],
      designOf(TERRACE, over, near),
    );
    const copies = document.roofs.slice(3);
    const others = document.roofs.slice(0, 3);
    for (const copy of copies) {
      for (const other of others) expect(roofsOverlap(copy.corners, other.corners)).toBe(false);
    }
  });

  it('a copy with too few names for its parts makes nothing', () => {
    expect(run([{ kind: 'copy_roof', roof: 0, ids: ['copy'] }], design).commits).toBe(0);
  });

  it('Delete on a row: that roof goes with what stands on it, and the line names what went', () => {
    const { state, document, commits } = run([{ kind: 'delete_roof', roof: 0 }], design);
    expect(commits).toBe(1);
    expect(document.roofs.map((roof) => roof.id)).toEqual(['shed']);
    expect(saidOf(state)).toEqual({ kind: 'roof_deleted', was: { kind: 'roof', number: 1 } });
  });

  it('Delete on the stair room’s row names it by its kind and its roof', () => {
    const { state, document } = run([{ kind: 'delete_roof', roof: 1 }], design);
    expect(document.roofs.map((roof) => roof.id)).toEqual(['terrace', 'shed']);
    expect(saidOf(state)).toEqual({ kind: 'roof_deleted', was: { kind: 'stair_room', with: 1 } });
  });
});
