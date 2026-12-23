import type { MeasurementSystem } from '../format/pack';
import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { EditRefusal } from './roof-check';
import { faultOf } from './roof-check';
import { roofCurvesOf } from './roof-curves';
import { cornerAdded, cornerDragged } from './roof-edit';
import { sizingResult } from './roof-entry';
import { ROOF_LINE_SAME_M, roofLinesOf } from './roof-lines';
import { roofMoved, roofTurned } from './roof-move';
import { roofNameOf } from './roof-names';
import { roofCurveBent, roofCurveSettled } from './roof-round';
import { edgeLengths, roofMiddle } from './roof-shape';
import type { SnapTargets } from './roof-snap';
import { lineEndDragged } from './roof-step-lines';
import {
  idle,
  type LineEndMover,
  type RoofGrip,
  type RoofSaid,
  type RoofStepOutcome,
  type RoofStepState,
  stay,
} from './roof-step-state';
import { roofSetFree, stuckOutBy } from './roof-sticks-out';

/**
 * The roof step's drags: a corner, the + on an edge, the move and turn
 * handles, a line's end — held, dragged and let go as one change.
 */

type Dragging = Extract<RoofStepState, { kind: 'dragging' }>;

/** The corner a grip moves: a dragged corner, or the one the + added; `null` for a whole roof. */
export function gripCorner(grip: RoofGrip): number | null {
  if (grip.kind === 'corner') return grip.corner;
  return grip.kind === 'plus' ? grip.edge + 1 : null;
}

export function grabbed(
  document: StudioDocument,
  grip: RoofGrip,
  at: GroundPoint,
  magnet: boolean,
  insides: SnapTargets['edges'] = [],
  lineEnd?: LineEndMover,
): RoofStepState | null {
  if (document.roofs[grip.roof] === undefined) return null;
  let base = document;
  if (grip.kind === 'plus') {
    const added = cornerAdded(document, grip.roof, grip.edge);
    if (added.kind !== 'done') return null;
    base = added.document;
  }
  const drag = { document: base, snap: null, fault: null, guides: [] };
  const held = {
    kind: 'dragging',
    grip,
    base,
    from: at,
    drag,
    degrees: 0,
    magnet,
    insides,
  } as const;
  return lineEnd === undefined ? held : { ...held, lineEnd };
}

/** The turn from where the handle was taken to where it is now, about the roof's middle. */
function turnOf(state: Dragging, at: GroundPoint): number {
  const middle = roofMiddle(state.base.roofs[state.grip.roof]?.corners ?? []);
  const from = Math.atan2(state.from.north - middle.north, state.from.east - middle.east);
  const now = Math.atan2(at.north - middle.north, at.east - middle.east);
  const degrees = ((now - from) * 180) / Math.PI;
  if (degrees > 180) return degrees - 360;
  return degrees < -180 ? degrees + 360 : degrees;
}

export function dragged(state: Dragging, at: GroundPoint): RoofStepState {
  const { grip, base, from, magnet, insides, reach } = state;
  const corner = gripCorner(grip);
  if (corner !== null)
    return { ...state, drag: cornerDragged(base, grip.roof, corner, at, magnet, reach) };
  if (grip.kind === 'curve') {
    const roof = base.roofs[grip.roof];
    const curve = roof === undefined ? undefined : roofCurvesOf(roof)[grip.curve];
    const document = curve === undefined ? base : roofCurveBent(base, grip.roof, curve, at, true);
    return {
      ...state,
      drag: {
        document,
        snap: null,
        fault: faultOf(document.roofs[grip.roof]?.corners ?? []),
        guides: [],
      },
    };
  }
  if (grip.kind === 'line_end') {
    const document = lineEndDragged(base, state.lineEnd, at);
    return { ...state, drag: { document, snap: null, fault: null, guides: [] } };
  }
  if (grip.kind === 'move') {
    const by = { east: at.east - from.east, north: at.north - from.north };
    const pullTo = magnet ? (insides ?? []) : null;
    return { ...state, drag: roofMoved(base, grip.roof, by, pullTo, reach) };
  }
  const turn = roofTurned(base, grip.roof, turnOf(state, at), magnet);
  return { ...state, drag: turn, degrees: turn.degrees };
}

const cornerMoved = (state: Dragging): RoofSaid => ({
  kind: 'corner_moved',
  snap: state.drag.snap,
});

const SAID_AFTER: Record<RoofGrip['kind'], (state: Dragging) => RoofSaid> = {
  // A + dragged out is a corner already in place: it says the move, never "drag it into place".
  plus: (state) =>
    state.drag.document === state.base ? { kind: 'corner_added' } : cornerMoved(state),
  corner: cornerMoved,
  move: () => ({ kind: 'roof_moved' }),
  line_end: () => ({ kind: 'line_moved' }),
  curve: (state) => {
    const { grip } = state;
    const done =
      grip.kind === 'curve'
        ? roofCurveSettled(state.drag.document, grip.roof, grip.curve)
        : state.drag.document;
    const count = (document: StudioDocument) =>
      roofCurvesOf(document.roofs[grip.roof] as Roof).length;
    return { kind: 'round_bent', straight: count(done) < count(state.base) };
  },
  turn: (state) => ({ kind: 'roof_turned', degrees: Math.round(state.degrees) }),
};

/** What a drag did to a roof's place: set it free of its roof, or left one past its roof's edge. */
export function placeSaid(
  base: StudioDocument,
  commit: StudioDocument,
  dragged: StudioDocument,
  roof: number,
): RoofSaid | null {
  const nameOf = (index: number) =>
    roofNameOf(commit, index) ?? { kind: 'roof', number: index + 1 };
  if (commit !== dragged) return { kind: 'set_free', roof, name: nameOf(roof) };
  const out = stuckOutBy(base, commit);
  return out === null ? null : { kind: 'sticks_out', roof: out, name: nameOf(out) };
}

/**
 * Where a line whose end was dragged now stands among the roof's lines: the one that keeps its
 * other end, nearest where the dragged end was. Its place may change as the roof is cut again.
 */
function lineAfterDrag(
  base: StudioDocument,
  after: StudioDocument,
  grip: Extract<RoofGrip, { kind: 'line_end' }>,
): number {
  const was = baseLine(base, grip);
  const roof = after.roofs[grip.roof];
  if (was === undefined || roof === undefined) return grip.line;
  const kept = (grip.end === 0 ? was.at(-1) : was[0]) as GroundPoint;
  const moved = (grip.end === 0 ? was[0] : was.at(-1)) as GroundPoint;
  const far = (a: GroundPoint, b: GroundPoint) => Math.hypot(a.east - b.east, a.north - b.north);
  let best = grip.line;
  let nearest = Number.POSITIVE_INFINITY;
  roofLinesOf(roof).forEach((line, index) => {
    const [from, to] = [line[0] as GroundPoint, line.at(-1) as GroundPoint];
    const other =
      far(from, kept) <= ROOF_LINE_SAME_M ? to : far(to, kept) <= ROOF_LINE_SAME_M ? from : null;
    if (other !== null && far(other, moved) < nearest) {
      nearest = far(other, moved);
      best = index;
    }
  });
  return best;
}

const baseLine = (base: StudioDocument, grip: Extract<RoofGrip, { kind: 'line_end' }>) => {
  const roof = base.roofs[grip.roof];
  return roof === undefined ? undefined : roofLinesOf(roof)[grip.line];
};

export function released(state: Dragging): RoofStepOutcome {
  const { drag, grip, base } = state;
  if (drag.fault === 'two_held')
    return stay(idle({ kind: 'refused', refusal: 'two_held' }, grip.roof));
  if (drag.fault !== null) {
    // A + let go with a fault keeps the corner it added, where it was added.
    return {
      state: idle({ kind: 'went_back', fault: drag.fault }, grip.roof),
      commit: grip.kind === 'plus' ? base : null,
    };
  }
  // A handle pressed and let go where it was changes nothing: no Undo step, no save. A line's end
  // let go keeps its line picked.
  if (grip.kind !== 'plus' && drag.document === base) {
    if (grip.kind !== 'line_end') return stay(idle(null, grip.roof));
    const line = { roof: grip.roof, line: grip.line };
    return stay({ kind: 'idle', roof: grip.roof, picked: null, said: null, line });
  }
  // A roof dragged clear of the roof it stood on is its own roof; one left past its edge stays. A
  // round side let go at its flattest is a straight side.
  const settled =
    grip.kind === 'curve' ? roofCurveSettled(drag.document, grip.roof, grip.curve) : drag.document;
  const commit = roofSetFree(settled, grip.roof);
  const said = placeSaid(base, commit, settled, grip.roof) ?? SAID_AFTER[grip.kind](state);
  // A line's end let go keeps its line picked: its other end, and its ×, stay in reach.
  if (grip.kind === 'line_end') {
    const line = { roof: grip.roof, line: lineAfterDrag(base, commit, grip) };
    return { state: { kind: 'idle', roof: grip.roof, picked: null, said, line }, commit };
  }
  return { state: idle(said, grip.roof), commit };
}

/** Why the length in the box, or the drag in hand, would be refused now. */
export function liveRefusal(
  state: RoofStepState,
  system: MeasurementSystem,
): { readonly refusal: EditRefusal | null; readonly held: number | null } {
  if (state.kind === 'dragging') return { refusal: state.drag.fault, held: null };
  if (state.kind !== 'sizing') return { refusal: null, held: null };
  const result = sizingResult(state, system);
  if (result.kind !== 'refused') return { refusal: null, held: null };
  const edge = result.refusal === 'held_length' ? result.edge : undefined;
  const corners = state.base.roofs[state.roof]?.corners ?? [];
  const held = edge === undefined ? null : (edgeLengths(corners)[edge] ?? null);
  return { refusal: result.refusal, held };
}
