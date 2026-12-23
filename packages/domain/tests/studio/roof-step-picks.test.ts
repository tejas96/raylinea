import { describe, expect, it } from 'vitest';
import type { StudioDocument } from '../../src/studio/document';
import { dragBeforeOf, handlesRoofOf, heldCircleOf } from '../../src/studio/roof-step-view';
import { CLOSE, drawn, p, RECTANGLE, run } from './roof-step-run';

describe('a corner drag that keeps a set length shows its circle', () => {
  it('runs round the far end of the set edge, at its length', () => {
    const sized = run([
      ...RECTANGLE,
      { kind: 'pick_length', roof: 0, edge: 0, system: 'metric' },
      { kind: 'type', entry: { main: '8', inches: '', measured: false } },
      { kind: 'set', system: 'metric' },
    ]).document;
    // Corner 1 ends the set edge 0: its drag keeps 8 m round corner 0.
    const { state } = run(
      [
        {
          kind: 'grab',
          grip: { kind: 'corner', roof: 0, corner: 1 },
          at: p(8, 0),
          system: 'metric',
          magnet: true,
        },
        { kind: 'drag', at: p(7, 2) },
      ],
      sized,
    );
    expect(heldCircleOf(state)).toEqual({ centre: p(0, 0), metres: expect.closeTo(8, 6) });
    expect(heldCircleOf(run([], sized).state)).toBeNull();
    // An allowed corner drag draws no shape behind it; a turn draws where it started.
    expect(dragBeforeOf(state)).toBeNull();
    const turning = run(
      [
        {
          kind: 'grab',
          grip: { kind: 'turn', roof: 0 },
          at: p(9, 3),
          system: 'metric',
          magnet: true,
        },
        { kind: 'drag', at: p(9, 5) },
      ],
      sized,
    ).state;
    expect(dragBeforeOf(turning)).toEqual(sized.roofs[0]?.corners);
  });
});

describe('the picked roof: its + dots and handles show, the others keep their corners', () => {
  const two = run(
    [
      { kind: 'draw', magnet: true },
      { kind: 'tap', at: p(20, 0), system: 'metric' },
      { kind: 'tap', at: p(26, 0), system: 'metric' },
      { kind: 'tap', at: p(26, 5), system: 'metric' },
      { kind: 'tap', at: p(20, 5), system: 'metric' },
      { ...CLOSE, id: 'roof-2' },
    ],
    drawn,
  );

  it('the roof just closed is picked; a tap inside another picks it; open ground picks none', () => {
    expect(handlesRoofOf(two.state, two.document)).toBe(1);
    const tapped = run([{ kind: 'tap', at: p(4, 3), system: 'metric' }], two.document);
    expect(handlesRoofOf(tapped.state, two.document)).toBe(0);
    const away = run([{ kind: 'tap', at: p(50, 50), system: 'metric' }], two.document);
    expect(handlesRoofOf(away.state, two.document)).toBeNull();
  });

  it('a roof Undo took away is picked no more: the lone roof left shows them', () => {
    // The second roof was picked when it closed; the design without it is the first alone.
    expect(handlesRoofOf(two.state, drawn)).toBe(0);
  });

  it('Cancel and a tap with a corner picked keep the roof picked', () => {
    const picked = run(
      [
        { kind: 'tap', at: p(4, 3), system: 'metric' },
        { kind: 'pick_corner', corner: { roof: 0, corner: 1 } },
        { kind: 'tap', at: p(50, 50), system: 'metric' },
      ],
      two.document,
    );
    expect(handlesRoofOf(picked.state, two.document)).toBe(0);
    const cancelled = run(
      [{ kind: 'tap', at: p(4, 3), system: 'metric' }, { kind: 'cancel' }],
      two.document,
    );
    expect(handlesRoofOf(cancelled.state, two.document)).toBe(0);
  });

  it('the way back lets the picked roof go, and its picked corner with it', () => {
    const gone = run(
      [
        { kind: 'tap', at: p(4, 3), system: 'metric' },
        { kind: 'pick_corner', corner: { roof: 0, corner: 1 } },
        { kind: 'let_go' },
      ],
      two.document,
    );
    expect(gone.state).toMatchObject({ kind: 'idle', roof: null, picked: null });
    expect(handlesRoofOf(gone.state, two.document)).toBeNull();
  });

  it('a lone roof always shows them; a drag keeps its roof picked after it ends', () => {
    expect(handlesRoofOf(run([], drawn).state, drawn)).toBe(0);
    const moved = run(
      [
        {
          kind: 'grab',
          grip: { kind: 'corner', roof: 0, corner: 2 },
          at: p(8, 6),
          system: 'metric',
          magnet: true,
        },
        { kind: 'drag', at: p(8.5, 6.5) },
        { kind: 'release' },
      ],
      two.document,
    );
    expect(handlesRoofOf(moved.state, moved.document)).toBe(0);
  });
});

describe('Undo and Redo: the bar names them, the roof stays picked', () => {
  it.each([
    [true, 'undone'],
    [false, 'redone'],
  ] as const)('undone %s: %s', (undone, kind) => {
    const { state } = run(
      [
        { kind: 'tap', at: p(4, 3), system: 'metric' },
        { kind: 'history', undone, change: 'shape', after: drawn },
      ],
      drawn,
    );
    expect(state).toEqual({ kind: 'idle', roof: 0, picked: null, said: { kind, change: 'shape' } });
  });

  it('a walk that waits in a later step changes nothing, and the bar says where; the roof stays picked', () => {
    const { state, commits } = run(
      [
        { kind: 'tap', at: p(4, 3), system: 'metric' },
        { kind: 'walk_waits', undone: true, step: 'objects' },
      ],
      drawn,
    );
    expect(state).toEqual({
      kind: 'idle',
      roof: 0,
      picked: null,
      said: { kind: 'walk_waits', undone: true, step: 'objects' },
    });
    expect(commits).toBe(0);
  });
});

describe('Undo and Redo keep the picked roof by its id, never by its number', () => {
  const two = run(
    [
      { kind: 'draw', magnet: true },
      { kind: 'tap', at: p(20, 0), system: 'metric' },
      { kind: 'tap', at: p(26, 0), system: 'metric' },
      { kind: 'tap', at: p(26, 5), system: 'metric' },
      { kind: 'tap', at: p(20, 5), system: 'metric' },
      { ...CLOSE, id: 'roof-2' },
    ],
    drawn,
  );
  const [first, second] = two.document.roofs;
  it.each([
    // the design after the step → the roof picked after it
    [
      'the roof before it went: the picked one keeps its id',
      { ...two.document, roofs: [second] },
      0,
    ],
    ['the picked roof itself went: none is picked', { ...two.document, roofs: [first] }, null],
    ['nothing moved', two.document, 1],
  ] as const)('%s', (_why, after, picked) => {
    const { state } = run(
      [
        { kind: 'tap', at: p(24, 3), system: 'metric' },
        { kind: 'history', undone: true, change: 'roof_deleted', after: after as StudioDocument },
      ],
      two.document,
    );
    expect(state.kind === 'idle' ? state.roof : 'busy').toBe(picked);
  });
});

describe('a removed corner says where it stood, to shrink away there', () => {
  it('the × on a picked corner', () => {
    const { state } = run(
      [{ kind: 'pick_corner', corner: { roof: 0, corner: 2 } }, { kind: 'remove_corner' }],
      drawn,
    );
    expect(state.kind === 'idle' && state.said).toEqual({ kind: 'corner_removed', at: p(8, 6) });
  });
});
