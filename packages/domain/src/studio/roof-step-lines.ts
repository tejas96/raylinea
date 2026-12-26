import { compassOf, sideBearing } from './compass';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { handFacesKept } from './roof-hand-faces';
import { lineRoofOf, onEdgeOrLine, roofLinesOf } from './roof-lines';
import {
  idle,
  type LinesInHand,
  type RoofStepEvent,
  type RoofStepOutcome,
  type RoofStepState,
  stay,
} from './roof-step-state';

/**
 * Lines traced with the pencil in the roof step. The pencil is the one it was: a drawing on a roof is a line or a roof on top, and the
 * person says which — Finish line, or Close shape as before. A line that closes an area cuts the
 * roof as one change, with Undo; one that meets nothing waits loose while the pencil is on. A
 * line on a roof is picked by a tap, taken off by its ×, and its ends drag.
 */

type Drawing = Extract<RoofStepState, { kind: 'drawing' }>;
type Event<K extends RoofStepEvent['kind']> = Extract<RoofStepEvent, { kind: K }>;

/**
 * The roof a drawing may finish on as a line, or `null` where it may not: two points on one roof;
 * or three and more on one roof that run from its edge (or a line on it) to its edge (or a line).
 * Fewer than two, a face of an Any-shape roof being drawn, or points off every roof: no line.
 */
export function lineOfferOf(state: Drawing, document: StudioDocument): number | null {
  const { corners } = state;
  if (state.faces !== undefined || corners.length < 2) return null;
  const roof = lineRoofOf(document, corners);
  if (roof === null) return null;
  if (corners.length === 2) return roof;
  const held = document.roofs[roof];
  const ends = [corners[0], corners.at(-1)] as const;
  const edgeToEdge =
    held !== undefined && ends.every((end) => end !== undefined && onEdgeOrLine(held, end));
  return edgeToEdge ? roof : null;
}

/**
 * The line over a drawing with no corner yet: what to tap for a roof, a stair room or a face, or what the
 * line just finished did, `slopes` its roof's faces now.
 */
export type DrawFirst =
  | { readonly kind: 'roof' | 'face' | 'stair_room' }
  | { readonly kind: 'cut'; readonly slopes: number };

export function drawFirstOf(state: Drawing, document: StudioDocument): DrawFirst | null {
  if (state.corners.length > 0) return null;
  if (state.faces !== undefined) return { kind: 'face' };
  if (state.lines === undefined)
    return { kind: state.from?.as === 'stair_room' ? 'stair_room' : 'roof' };
  const roof = document.roofs[state.lines.roof];
  if (state.lines.acts.at(-1)?.kind !== 'cut' || roof === undefined) return null;
  return { kind: 'cut', slopes: handFacesKept(roof).length };
}

const NO_LINES = (roof: number): LinesInHand => ({ roof, loose: [], acts: [], undone: [] });

/** Finish line: the drawing cuts the roof it lands on, or waits loose; the pencil stays on. */
export function lineFinished(
  state: RoofStepState,
  event: Event<'finish_line'>,
  document: StudioDocument,
): RoofStepOutcome {
  if (state.kind !== 'drawing') return stay(state);
  const roof = lineOfferOf(state, document);
  if (roof === null) return stay(state);
  // Lines left loose on another roof are that roof's; a line here starts this roof's own.
  const held = state.lines?.roof === roof ? state.lines : NO_LINES(roof);
  const done = event.finish(roof, state.corners, held.loose);
  if (done.kind === 'refused') return stay({ ...state, refused: done.refusal });
  const { undone: _undone, ...rest } = state;
  const next = { ...rest, corners: [], spot: null, refused: null, wiped: null };
  if (done.kind === 'loose') {
    const acts = [...held.acts, { kind: 'loose' } as const];
    return stay({ ...next, lines: { ...held, loose: done.loose, acts, undone: [] } });
  }
  const cut = { kind: 'cut', before: held.loose, after: done.loose } as const;
  const lines = { roof, loose: done.loose, acts: [...held.acts, cut], undone: [] };
  return { state: { ...next, lines }, commit: done.document };
}

/** Undo with nothing drawn, just after a line that waits loose: that line goes. */
export function looseUndone(state: Drawing): RoofStepOutcome | null {
  const lines = state.lines;
  if (state.corners.length > 0 || state.wiped !== null || lines === undefined) return null;
  if (lines.acts.at(-1)?.kind !== 'loose') return null;
  const loose = lines.loose.slice(0, -1);
  return stay({
    ...state,
    lines: { ...lines, loose, acts: lines.acts.slice(0, -1) },
    refused: null,
  });
}

/**
 * Undo or Redo of the design while lines are traced: an undone cut brings back the lines that
 * waited loose before it, a redone one those that waited after it.
 */
export function linesWalked(state: Drawing, undone: boolean): RoofStepOutcome {
  const lines = state.lines;
  if (lines === undefined) return stay(state);
  if (undone) {
    const last = lines.acts.at(-1);
    if (last?.kind !== 'cut') return stay(state);
    const back = { ...lines, loose: last.before, acts: lines.acts.slice(0, -1) };
    return stay({ ...state, lines: { ...back, undone: [...lines.undone, last] } });
  }
  const again = lines.undone.at(-1);
  if (again === undefined) return stay(state);
  const on = { ...lines, loose: again.after, acts: [...lines.acts, again] };
  return stay({ ...state, lines: { ...on, undone: lines.undone.slice(0, -1) } });
}

/** A line picked by a tap, or let go; its roof is picked with it. */
export function linePicked(state: RoofStepState, event: Event<'pick_line'>): RoofStepOutcome {
  if (state.kind !== 'idle') return stay(state);
  if (event.line === null) return stay(idle(null, state.roof));
  const picked = { kind: 'idle', roof: event.line.roof, picked: null, line: event.line } as const;
  return stay({ ...picked, said: { kind: 'line_picked' } });
}

/** × on the picked line: it goes, as one change. */
export function lineGone(
  state: RoofStepState,
  event: Event<'remove_line'>,
  document: StudioDocument,
): RoofStepOutcome {
  if (state.kind !== 'idle' || state.line == null) return stay(state);
  const roof = document.roofs[state.line.roof];
  if (roof === undefined || roofLinesOf(roof)[state.line.line] === undefined) {
    return stay({ ...state, line: null });
  }
  const { document: commit, shape, others } = event.removed(state.line);
  return { state: idle({ kind: 'line_removed', shape, others }, state.line.roof), commit };
}

/** A face's arrow tapped: the face goes down to its next side, as one change, and the bar says so. */
export function faceTurned(
  state: RoofStepState,
  { roof, face, turned }: Event<'turn_face'>,
  document: StudioDocument,
): RoofStepOutcome {
  if (state.kind !== 'idle') return stay(state);
  const commit = turned(roof, face);
  const now = commit.roofs[roof];
  const held = now === undefined ? undefined : handFacesKept(now)[face];
  if (commit === document || held === undefined) return stay(state);
  const way = compassOf(sideBearing(held.corners, held.lowSide % held.corners.length));
  return { state: idle({ kind: 'face_turned', face: face + 1, way }, roof), commit };
}

/** A line's end in hand: the design with it slid toward `at`, or as it was where it may not go. */
export function lineEndDragged(
  base: StudioDocument,
  mover: ((to: GroundPoint) => StudioDocument | null) | undefined,
  at: GroundPoint,
): StudioDocument {
  return mover?.(at) ?? base;
}
