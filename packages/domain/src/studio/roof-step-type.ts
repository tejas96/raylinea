import type { MeasurementSystem } from '../format/pack';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { type DrawnFrom, meetingDrawn } from './roof-drawn-from';
import { placedAt } from './roof-place';
import {
  idle,
  type PlacingAsked,
  type RoofStepEvent,
  type RoofStepOutcome,
  type RoofStepState,
  stay,
} from './roof-step-state';
import { typedInUnits, typedPair, typedResult, typedRoof, typedStart } from './roof-type';

/**
 * The roof step's Type the size: the card opens from looking, or from a
 * drawing with no corner yet; its numbers change; Place roof stands the rectangle as one change.
 * The reducer (`roof-step.ts`) routes each event here.
 */

type Typing = Extract<RoofStepState, { kind: 'typing' }>;

/** The card opens: from looking, or from a drawing not begun (its first corner takes the card away). */
export function typingOpened(
  state: RoofStepState,
  event: Extract<RoofStepEvent, { kind: 'type_size' }>,
  document: StudioDocument,
): RoofStepOutcome {
  const fromDrawing = state.kind === 'drawing' && state.corners.length === 0;
  if (state.kind !== 'idle' && !fromDrawing) return stay(state);
  const drawn = state.kind === 'drawing' ? state.from : undefined;
  // A thing's size is its own: once its outline is wiped, a typed roof is a new one beside it.
  const from = drawn?.as === 'stair_room' ? drawn : undefined;
  // A stair room stands on a roof.
  const onRoof = from !== undefined;
  const size = typedStart(document.roofs, from?.size ?? event.start, event.system, onRoof);
  return stay({ kind: 'typing', ...size, ...(from === undefined ? {} : { from }) });
}

export function typingEntered(
  state: Typing,
  event: Extract<RoofStepEvent, { kind: 'type_entry' }>,
): RoofStepOutcome {
  return stay({
    ...state,
    length: event.length ?? state.length,
    width: event.width ?? state.width,
    pair: null,
    set: {
      length: state.set.length || event.length !== undefined,
      width: state.set.width || event.width !== undefined,
    },
  });
}

export function typingPaired(state: Typing, text: string): RoofStepOutcome {
  return stay({ ...state, ...typedPair(state, text) });
}

export function typingInUnits(
  state: Typing,
  from: MeasurementSystem,
  to: MeasurementSystem,
): RoofStepOutcome {
  return from === to ? stay(state) : stay({ ...state, ...typedInUnits(state, from, to) });
}

/** Place roof: the rectangle stands, picked, as one change; a refused card stays as it is. */
export function typingPlaced(
  state: Typing,
  event: Extract<RoofStepEvent, { kind: 'place' }>,
  document: StudioDocument,
): RoofStepOutcome {
  const result = typedResult(state, document, event.system);
  if (result.kind !== 'ready') return stay(state);
  const { placing } = event;
  // The first roof keeps the picture it stands on, as a drawn one does.
  const first = document.roofs.length === 0 && document.drawnOn === null;
  const on = { ...document, drawnOn: first ? event.stamp : document.drawnOn };
  if (state.from !== undefined && placing !== undefined) {
    return partPlaced(result.corners, { state, from: state.from }, { ...event, placing }, on);
  }
  return {
    state: idle(
      {
        kind: 'placed',
        onPicture: event.stamp !== null,
        beside: state.place.kind === 'beside' ? state.place.roof : null,
      },
      document.roofs.length,
    ),
    commit: { ...on, roofs: [...on.roofs, typedRoof(result.corners, event.id, state.set)] },
  };
}

/** A stair room of a typed size stands on its roof, as one drawn there does. */
function partPlaced(
  corners: readonly GroundPoint[],
  { state, from }: { readonly state: Typing; readonly from: DrawnFrom },
  { id, placing }: { readonly id: string; readonly placing: PlacingAsked },
  document: StudioDocument,
): RoofStepOutcome {
  const { meet, ...rest } = placing;
  const index = document.roofs.length;
  const drawn = typedRoof(corners, id, state.set);
  const meeting = meetingDrawn(meet(corners), from);
  const { roof, became } = placedAt(document, drawn, index, { ...rest, meeting }, from);
  return {
    state: idle({ kind: 'closed', became }, index),
    commit: { ...document, roofs: [...document.roofs, roof] },
  };
}
