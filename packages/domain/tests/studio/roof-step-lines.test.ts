import { describe, expect, it } from 'vitest';
import type { StudioDocument } from '../../src/studio/document';
import { linesRedo, linesWalk } from '../../src/studio/roof-line-hand';
import { roofLineFinished } from '../../src/studio/roof-line-set';
import { roofStepAfter } from '../../src/studio/roof-step';
import {
  ROOF_STEP_START,
  type RoofStepEvent,
  type RoofStepState,
} from '../../src/studio/roof-step-state';
import { roofBarOf } from '../../src/studio/roof-step-view';
import { box, designOf, FACTS, p, roofOf } from './roof-meet-support';

/**
 * Lines traced with the pencil in the roof step (the pencil plan's 4.1 and 4.3): the
 * pill offers what the drawing can be, a line cuts the roof as one Undo, a loose line waits.
 */

const LATITUDE = 17;
type Step = RoofStepEvent | ((now: StudioDocument) => RoofStepEvent);

/** Events run in order, each built against the design as it stands: as the studio's hook does. */
function run(
  steps: readonly Step[],
  from: StudioDocument = designOf(roofOf('house', box(0, 0, 10, 6))),
) {
  let state: RoofStepState = ROOF_STEP_START;
  let document = from;
  const commits: StudioDocument[] = [];
  for (const step of steps) {
    const event = typeof step === 'function' ? step(document) : step;
    const outcome = roofStepAfter(state, event, document);
    state = outcome.state;
    if (outcome.commit !== null) {
      commits.push(document);
      document = outcome.commit;
    }
  }
  return { state, document, commits };
}

const DRAW: RoofStepEvent = { kind: 'draw', magnet: false };
const tap = (east: number, north: number): RoofStepEvent => ({
  kind: 'tap',
  at: p(east, north),
  system: 'metric',
});
const FINISH: Step = (now) => ({
  kind: 'finish_line',
  finish: (roof, line, loose) => roofLineFinished(now, roof, line, loose, FACTS, LATITUDE),
});
const barOf = (state: RoofStepState, document: StudioDocument) =>
  roofBarOf(state, document, false, 'metric');

describe('the pill offers what the drawing can be', () => {
  it.each([
    ['one point on a roof: nothing yet', [tap(2, 3)], null, false],
    ['two points on a roof: Finish line alone', [tap(0, 3), tap(5, 3)], 0, false],
    [
      'three points from edge to edge: Finish line and Close shape',
      [tap(0, 3), tap(5, 4), tap(10, 3)],
      0,
      true,
    ],
    [
      'three points inside: Close shape alone, a roof on top',
      [tap(2, 2), tap(4, 2), tap(4, 4)],
      null,
      true,
    ],
    ['two points, one off the roof: no line', [tap(5, 3), tap(12, 3)], null, false],
  ])('%s', (_name, taps, line, canClose) => {
    const { state, document } = run([DRAW, ...taps]);
    const bar = barOf(state, document);
    expect(bar.kind === 'drawing' ? (bar.line?.roof ?? null) : 'none').toBe(line);
    expect(bar.kind === 'drawing' ? bar.canClose : 'none').toBe(canClose);
  });

  it('the pill names the roof the line is on', () => {
    const { state, document } = run([DRAW, tap(0, 3), tap(5, 3)]);
    const bar = barOf(state, document);
    expect(bar.kind === 'drawing' ? bar.line?.name : null).toEqual({ kind: 'roof', number: 1 });
  });

  it('a face of an Any-shape roof being drawn is never a line', () => {
    const { state, document } = run([
      { kind: 'draw_faces', roof: 0, magnet: false },
      tap(0, 0),
      tap(10, 0),
    ]);
    const bar = barOf(state, document);
    expect(bar.kind === 'drawing' ? bar.line : 'none').toBe(null);
  });
});

describe('Finish line', () => {
  it('a gable by one line: one change, the pencil stays on for the next line', () => {
    const { state, document, commits } = run([DRAW, tap(0, 3), tap(10, 3), FINISH]);
    expect(commits).toHaveLength(1);
    expect(state.kind).toBe('drawing');
    expect(state.kind === 'drawing' ? state.corners : null).toEqual([]);
    expect(document.roofs[0]?.shape?.faces).toHaveLength(2);
  });

  it('a line that meets nothing waits loose: no change, and Undo takes it up', () => {
    const traced = run([DRAW, tap(3, 3), tap(7, 3), FINISH]);
    expect(traced.commits).toHaveLength(0);
    expect(traced.state.kind === 'drawing' ? traced.state.lines?.loose : null).toHaveLength(1);
    expect(barOf(traced.state, traced.document)).toMatchObject({ canUndo: true, loose: 1 });
    const undone = roofStepAfter(traced.state, { kind: 'undo_corner' }, traced.document);
    expect(undone.state.kind === 'drawing' ? undone.state.lines?.loose : null).toEqual([]);
  });

  it('a hip by five lines: four faces; each line that closed an area is one change', () => {
    const { document, commits } = run([
      DRAW,
      ...[
        [3, 3, 7, 3],
        [0, 0, 3, 3],
        [0, 6, 3, 3],
        [10, 0, 7, 3],
        [10, 6, 7, 3],
      ].flatMap(([a, b, c, d]) => [
        tap(a as number, b as number),
        tap(c as number, d as number),
        FINISH,
      ]),
    ]);
    expect(document.roofs[0]?.shape?.faces).toHaveLength(4);
    expect(commits.length).toBeGreaterThan(0);
  });

  it('a stopped pencil drops the loose lines; Undo brings them back with the pencil', () => {
    const traced = run([DRAW, tap(3, 3), tap(7, 3), FINISH, { kind: 'cancel' }]);
    expect(traced.state.kind).toBe('idle');
    const back = roofStepAfter(traced.state, { kind: 'undo_corner' }, traced.document);
    expect(back.state.kind === 'drawing' ? back.state.lines?.loose : null).toHaveLength(1);
  });

  it('Undo of a cut brings back the lines that waited loose before it', () => {
    const traced = run([DRAW, tap(3, 3), tap(7, 3), FINISH, tap(0, 3), tap(3, 3), FINISH]);
    // The two lines met nothing at (7, 3): still loose, nothing cut.
    expect(traced.commits).toHaveLength(0);
    const cut = run([
      DRAW,
      tap(3, 3),
      tap(7, 3),
      FINISH,
      tap(0, 3),
      tap(3, 3),
      FINISH,
      tap(7, 3),
      tap(10, 3),
      FINISH,
    ]);
    expect(cut.commits).toHaveLength(1);
    expect(cut.state.kind === 'drawing' ? cut.state.lines?.loose : null).toEqual([]);
    const walked = roofStepAfter(
      cut.state,
      {
        kind: 'history',
        undone: true,
        change: { kind: 'roof_drawn' } as never,
        after: cut.commits[0] as StudioDocument,
      },
      cut.document,
    );
    expect(walked.state.kind === 'drawing' ? walked.state.lines?.loose : null).toHaveLength(2);
  });

  it('a loose line, then a cut: Undo takes the cut first, from the design, and Redo puts it back', () => {
    const cut = run([
      DRAW,
      tap(3, 3),
      tap(7, 3),
      FINISH,
      tap(0, 0),
      tap(3, 3),
      FINISH,
      tap(0, 6),
      tap(3, 3),
      FINISH,
    ]);
    expect(cut.commits).toHaveLength(1);
    const lines = cut.state.kind === 'drawing' ? cut.state.lines : undefined;
    expect(linesWalk(lines)).toBe(true);
    const history = (undone: boolean) =>
      ({
        kind: 'history',
        undone,
        change: { kind: 'roof_drawn' } as never,
        after: cut.document,
      }) as const;
    const back = roofStepAfter(cut.state, history(true), cut.document);
    const backLines = back.state.kind === 'drawing' ? back.state.lines : undefined;
    // The line that cut goes; the two that waited loose before it wait again.
    expect(backLines?.loose).toHaveLength(2);
    expect(linesWalk(backLines)).toBe(false);
    const again = roofStepAfter(back.state, history(false), cut.document);
    expect(again.state.kind === 'drawing' ? again.state.lines?.loose : null).toEqual(lines?.loose);
  });

  it('cut, Undo, then a loose line: Redo waits no more, as a new change drops it', () => {
    const cut = run([DRAW, tap(0, 3), tap(10, 3), FINISH]);
    const history = {
      kind: 'history',
      undone: true,
      change: { kind: 'roof_drawn' } as never,
      after: cut.commits[0] as StudioDocument,
    } as const;
    const back = roofStepAfter(cut.state, history, cut.document);
    const backLines = back.state.kind === 'drawing' ? back.state.lines : undefined;
    expect(linesRedo(backLines)).toBe(true);
    const undoneDoc = cut.commits[0] as StudioDocument;
    let state = back.state;
    for (const event of [tap(3, 3), tap(7, 3)])
      state = roofStepAfter(state, event, undoneDoc).state;
    const loose = roofStepAfter(
      state,
      (FINISH as (now: StudioDocument) => RoofStepEvent)(undoneDoc),
      undoneDoc,
    );
    expect(linesRedo(loose.state.kind === 'drawing' ? loose.state.lines : undefined)).toBe(false);
  });

  it('the 33rd face is refused, and the drawing stays to change', () => {
    const long = designOf(roofOf('long', box(0, 0, 100, 6)));
    const cuts = Array.from({ length: 31 }, (_, i) => [
      tap((i + 1) * 3, 0),
      tap((i + 1) * 3, 6),
      FINISH,
    ]).flat();
    const { state } = run([DRAW, ...cuts, tap(97, 0), tap(97, 6), FINISH], long);
    expect(state.kind === 'drawing' ? state.refused : null).toBe('too_many_faces');
    expect(state.kind === 'drawing' ? state.corners : null).toHaveLength(2);
  });

  it('Close shape on a roof is a roof on top, as before', () => {
    const { document } = run([
      DRAW,
      tap(2, 2),
      tap(4, 2),
      tap(4, 4),
      tap(2, 4),
      { kind: 'close', id: 'stair', tracedOn: 'sky', stamp: null, ghost: false },
    ]);
    expect(document.roofs).toHaveLength(2);
    expect(document.roofs[0]?.shape).toBeUndefined();
  });
});
