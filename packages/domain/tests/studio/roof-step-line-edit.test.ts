import { describe, expect, it } from 'vitest';
import type { StudioDocument } from '../../src/studio/document';
import {
  roofLineEndMoved,
  roofLineFinished,
  roofLineRemoved,
} from '../../src/studio/roof-line-set';
import { roofLinesOf } from '../../src/studio/roof-lines';
import { roofStepAfter } from '../../src/studio/roof-step';
import {
  ROOF_STEP_START,
  type RoofStepEvent,
  type RoofStepState,
} from '../../src/studio/roof-step-state';
import { roofBarOf } from '../../src/studio/roof-step-view';
import { box, designOf, FACTS, p, roofOf } from './roof-meet-support';

/** A line on a roof changed later in the roof step (the pencil plan's 4.3). */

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
const _barOf = (state: RoofStepState, document: StudioDocument) =>
  roofBarOf(state, document, false, 'metric');

describe('a line changed later', () => {
  const gable = run([DRAW, tap(0, 3), tap(10, 3), FINISH, { kind: 'cancel' }]).document;
  it('a tap picks it, a tap off lets it go', () => {
    const picked = run([{ kind: 'pick_line', line: { roof: 0, line: 0 } }], gable);
    expect(picked.state).toMatchObject({ kind: 'idle', roof: 0, line: { roof: 0, line: 0 } });
    const off = roofStepAfter(picked.state, tap(50, 50), gable);
    expect(off.state.kind === 'idle' ? (off.state.line ?? null) : 'none').toBe(null);
  });

  it.each([
    ['a tap on the line picks it and its roof', 4, 3.2, { roof: 0, line: 0 }],
    ['a tap inside the roof away from it picks the roof alone', 4, 1, null],
  ])('%s', (_name, east, north, line) => {
    const { state } = run(
      [{ kind: 'tap', at: p(east, north), system: 'metric', reach: 0.5 }],
      gable,
    );
    expect(state).toMatchObject({ kind: 'idle', roof: 0 });
    expect(state.kind === 'idle' ? (state.line ?? null) : 'none').toEqual(line);
  });

  it('a tap on a roof drawn on top, beside a line on the roof under it, picks the roof on top', () => {
    const stair = { ...roofOf('stair', box(3, 2.5, 2, 2)), on: 'house' };
    const both = { ...gable, roofs: [...gable.roofs, stair] };
    const { state } = run([{ kind: 'tap', at: p(4, 3.1), system: 'metric', reach: 0.5 }], both);
    expect(state).toMatchObject({ kind: 'idle', roof: 1 });
    expect(state.kind === 'idle' ? (state.line ?? null) : 'none').toBe(null);
  });

  it('× takes it off as one change', () => {
    const { document, commits, state } = run(
      [
        { kind: 'pick_line', line: { roof: 0, line: 0 } },
        (now) => ({
          kind: 'remove_line',
          removed: (line) => roofLineRemoved(now, line.roof, line.line, FACTS, LATITUDE),
        }),
      ],
      gable,
    );
    expect(commits).toHaveLength(1);
    expect(roofLinesOf(document.roofs[0] as never)).toEqual([]);
    expect(state).toMatchObject({ kind: 'idle', said: { kind: 'line_removed' } });
  });

  it('its end drags along the edge: one change when let go', () => {
    const { document, commits } = run(
      [
        (now) => ({
          kind: 'grab',
          grip: { kind: 'line_end', roof: 0, line: 0, end: 0 },
          at: p(0, 3),
          system: 'metric',
          magnet: false,
          lineEnd: (to) => ({
            ...now,
            roofs: now.roofs.map((roof) => ({
              ...roof,
              corners: roof.corners,
              id: `${roof.id}-${to.north}`,
            })),
          }),
        }),
        { kind: 'drag', at: p(0, 4) },
        { kind: 'release' },
      ],
      gable,
    );
    expect(commits).toHaveLength(1);
    expect(document.roofs[0]?.id).toBe('house-4');
  });

  it('its end let go: the line stays picked, its other end and its × in reach', () => {
    const { state } = run(
      [
        (now) => ({
          kind: 'grab',
          grip: { kind: 'line_end', roof: 0, line: 0, end: 0 },
          at: p(0, 3),
          system: 'metric',
          magnet: false,
          lineEnd: () => ({ ...now, roofs: [...now.roofs] }),
        }),
        { kind: 'drag', at: p(0, 4) },
        { kind: 'release' },
      ],
      gable,
    );
    expect(state).toMatchObject({
      kind: 'idle',
      roof: 0,
      line: { roof: 0, line: 0 },
      said: { kind: 'line_moved' },
    });
  });

  it('its end let go after a real drag: the line picked is the one dragged, found by its other end', () => {
    const two = run([
      DRAW,
      tap(0, 3),
      tap(10, 3),
      FINISH,
      tap(5, 3),
      tap(5, 6),
      FINISH,
      { kind: 'cancel' },
    ]).document;
    const lines = roofLinesOf(two.roofs[0] as never);
    const upright = lines.findIndex((each) => each[0]?.east === each.at(-1)?.east);
    const end = lines[upright]?.[0]?.north === 6 ? 0 : 1;
    const { state, document } = run(
      [
        (now) => ({
          kind: 'grab',
          grip: { kind: 'line_end', roof: 0, line: upright, end },
          at: p(5, 6),
          system: 'metric',
          magnet: false,
          lineEnd: (to) => roofLineEndMoved(now, 0, upright, end, to, FACTS, LATITUDE),
        }),
        { kind: 'drag', at: p(7, 6.5) },
        { kind: 'release' },
      ],
      two,
    );
    const picked = state.kind === 'idle' ? state.line : null;
    const now = picked == null ? undefined : roofLinesOf(document.roofs[0] as never)[picked.line];
    expect(
      now?.some((point) => Math.abs(point.east - 7) < 0.02 && Math.abs(point.north - 6) < 0.02),
    ).toBe(true);
  });

  it('its end pressed and let go where it was: the line stays picked', () => {
    const { state, commits } = run(
      [
        { kind: 'pick_line', line: { roof: 0, line: 0 } },
        (now) => ({
          kind: 'grab',
          grip: { kind: 'line_end', roof: 0, line: 0, end: 0 },
          at: p(0, 3),
          system: 'metric',
          magnet: false,
          lineEnd: () => now,
        }),
        { kind: 'release' },
      ],
      gable,
    );
    expect(commits).toHaveLength(0);
    expect(state).toMatchObject({ kind: 'idle', line: { roof: 0, line: 0 } });
  });
});
