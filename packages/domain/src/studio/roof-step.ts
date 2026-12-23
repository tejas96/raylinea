import type { StudioDocument } from './document';
import { cornerRemoved } from './roof-edit';
import { followAlong } from './roof-follow';
import { roofNameOf } from './roof-names';
import { roofMadeRound, roundOfferOf } from './roof-round';
import { ROOF_CORNERS_MAX } from './roof-shape';
import { copied, deleted } from './roof-step-copy';
import { dragged, grabbed, placeSaid, released } from './roof-step-drag';
import {
  cornerUndone,
  drawing,
  drawTargetsOf,
  roofHeld,
  spotAt,
  stopped,
  tapped,
} from './roof-step-draw';
import { faceClosed, facesDrawn } from './roof-step-faces';
import {
  committedLength,
  lengthKept,
  lengthPicked,
  lengthStepped,
  thenKept,
} from './roof-step-length';
import { lineFinished, lineGone, linePicked, linesWalked, looseUndone } from './roof-step-lines';
import { materialSet, sideWalled } from './roof-step-own';
import { closed, cutBack, joinedIn, kindMade } from './roof-step-place';
import {
  idle,
  type RoofSaid,
  type RoofStepEvent,
  type RoofStepOutcome,
  type RoofStepState,
  stay,
} from './roof-step-state';
import {
  typingEntered,
  typingInUnits,
  typingOpened,
  typingPaired,
  typingPlaced,
} from './roof-step-type';

/**
 * The roof step's reducer (`T-M05-002`, part b): drawing a roof, sizing an edge, dragging a corner or
 * a handle — or none of these. Each act that changes the design ends in ONE committed document, one
 * Undo; what is in hand shows as a preview and is never saved. `packages/data` holds the history,
 * the save queue and the clock; this reducer holds every decision (`CLAUDE.md` Law 11).
 */

export { gripCorner } from './roof-step-drag';

function cornerGone(state: RoofStepState, document: StudioDocument): RoofStepOutcome {
  if (state.kind !== 'idle' || state.picked === null) return stay(state);
  const removed = cornerRemoved(document, state.picked.roof, state.picked.corner);
  if (removed.kind === 'refused') {
    return stay(idle({ kind: 'refused', refusal: removed.refusal }, state.roof, state.picked));
  }
  const at = document.roofs[state.picked.roof]?.corners[state.picked.corner];
  const gone: RoofSaid | null = at === undefined ? null : { kind: 'corner_removed', at };
  // A roof made smaller keeps its new shape: what now sticks out past it is said, to check.
  const said = placeSaid(document, removed.document, removed.document, state.picked.roof) ?? gone;
  return { state: idle(said, state.roof), commit: removed.document };
}

/** One handler per event, in the state it fits; in any other state the event is nothing. */
type Handlers = {
  readonly [K in RoofStepEvent['kind']]: (
    state: RoofStepState,
    event: Extract<RoofStepEvent, { kind: K }>,
    document: StudioDocument,
  ) => RoofStepOutcome;
};

function inState<K extends RoofStepState['kind']>(
  state: RoofStepState,
  kind: K,
  then: (state: Extract<RoofStepState, { kind: K }>) => RoofStepOutcome,
): RoofStepOutcome {
  return state.kind === kind ? then(state as Extract<RoofStepState, { kind: K }>) : stay(state);
}

const ON: Handlers = {
  draw: (state, { magnet, grid, corners }) =>
    state.kind === 'drawing' && corners === undefined
      ? stay(state)
      : stay(drawing(magnet, corners ?? [], grid ?? false)),
  draw_faces: facesDrawn,
  type_size: typingOpened,
  type_entry: (state, event) => inState(state, 'typing', (typing) => typingEntered(typing, event)),
  type_pair: (state, { text }) => inState(state, 'typing', (typing) => typingPaired(typing, text)),
  type_units: (state, { from, to }) =>
    inState(state, 'typing', (typing) => typingInUnits(typing, from, to)),
  place: (state, event, document) =>
    inState(state, 'typing', (typing) => typingPlaced(typing, event, document)),
  // The spot under a still pointer snaps again with the magnet as it is now: what shows is where a
  // tap would place the corner. A drag in hand pulls by it from its next move.
  magnet: (state, { magnet }, document) => {
    if (state.kind === 'dragging') return stay({ ...state, magnet });
    // A stopped drawing taken up again by Undo draws with the magnet as it is now.
    if (state.kind === 'idle' && state.left)
      return stay({ ...state, left: { ...state.left, magnet } });
    return inState(state, 'drawing', (held) => {
      const { pointer } = held;
      const targets = drawTargetsOf(held, document);
      return stay({ ...held, magnet, spot: spotAt({ ...held, magnet }, pointer, targets) });
    });
  },
  wipe: (state) =>
    inState(state, 'drawing', (held) =>
      held.corners.length < 2
        ? stay(held)
        : stay({ ...held, corners: [], wiped: held.corners, spot: null, refused: null }),
    ),
  delete_roof: deleted,
  make: kindMade,
  join: joinedIn,
  cut_to_edge: cutBack,
  copy_roof: copied,
  side_wall: sideWalled,
  material: materialSet,
  cancel: stopped,
  // Undo in another step walks that step's history: it never takes this step's stopped drawing up
  // again. A drawing or a size card in hand is kept as it is, for the step's return.
  step_left: (state) => inState(state, 'idle', (held) => stay(idle(null, roofHeld(held)))),
  // A stopped drawing Undo can take up again is kept.
  let_go: (state) =>
    inState(state, 'idle', (held) => stay({ ...held, roof: null, picked: null, said: null })),
  hover: (state, { at, reach }, document) =>
    inState(state, 'drawing', (held) => {
      const told = { ...held, ...(reach === undefined ? {} : { reach }) };
      const targets = drawTargetsOf(told, document, at);
      // The pointer moved on: a refusal of the last tap is behind it; the spot says its own.
      return stay({ ...told, pointer: at, spot: spotAt(told, at, targets), refused: null });
    }),
  tap: (state, { at, system, reach }, document) => {
    if (state.kind === 'sizing') return thenKept(state, system, document, (kept) => stay(kept));
    const told = state.kind === 'drawing' && reach !== undefined ? { ...state, reach } : state;
    return tapped(told, at, document, reach);
  },
  follow: (state, _event, document) =>
    inState(state, 'drawing', (held) => {
      const along = followAlong(held.corners, drawTargetsOf(held, document));
      if (along === null || held.corners.length + along.corners.length > ROOF_CORNERS_MAX)
        return stay(held);
      return stay({
        ...held,
        corners: [...held.corners, ...along.corners],
        spot: null,
        refused: null,
      });
    }),
  undo_corner: (state) =>
    (state.kind === 'drawing' ? looseUndone(state) : null) ?? cornerUndone(state),
  close: (state, event, document) =>
    state.kind === 'drawing' && state.faces !== undefined
      ? faceClosed(state, event)
      : closed(state, event, document),
  pick_length: (state, event, document) =>
    state.kind === 'typing'
      ? stay(state)
      : thenKept(state, event.system, document, (kept, at) => lengthPicked(kept, event, at)),
  type: (state, { entry }) =>
    inState(state, 'sizing', (sizing) => stay({ ...sizing, entry, asking: false })),
  step: (state, { by, system }) =>
    inState(state, 'sizing', (sizing) => lengthStepped(sizing, by, system)),
  set: (state, { system }) => inState(state, 'sizing', (sizing) => lengthKept(sizing, system)),
  confirm: (state, { use, system }) =>
    inState(state, 'sizing', (sizing) =>
      use ? committedLength(sizing, system) : stay({ ...sizing, asking: false }),
    ),
  grab: (state, { grip, at, system, magnet, insides, lineEnd }, document) =>
    state.kind === 'drawing' || state.kind === 'typing'
      ? stay(state)
      : thenKept(state, system, document, (kept, now) =>
          stay(grabbed(now, grip, at, magnet, insides, lineEnd) ?? kept),
        ),
  drag: (state, { at, reach }) =>
    inState(state, 'dragging', (held) =>
      stay(dragged(reach === undefined ? held : { ...held, reach }, at)),
    ),
  release: (state) => inState(state, 'dragging', released),
  pick_corner: (state, { corner }) =>
    inState(state, 'idle', (looking) =>
      stay(
        corner === null
          ? idle(null, looking.roof)
          : idle({ kind: 'corner_picked' }, corner.roof, corner),
      ),
    ),
  remove_corner: (state, _event, document) => cornerGone(state, document),
  finish_line: lineFinished,
  make_round: (state, { roof }, document) => {
    const held = document.roofs[roof];
    const curve = held === undefined ? null : roundOfferOf(held);
    if (state.kind !== 'idle' || curve === null) return stay(state);
    return {
      state: idle({ kind: 'made_round', roof, full: curve.sides === held?.corners.length }, roof),
      commit: roofMadeRound(document, roof, curve),
    };
  },
  pick_line: linePicked,
  remove_line: lineGone,
  walk_waits: (state, { undone, step }) =>
    inState(state, 'idle', ({ roof, said }) => {
      const press = said?.kind === 'walk_waits' ? said.press + 1 : 1;
      return stay(idle({ kind: 'walk_waits', undone, step, press }, roof));
    }),
  // The picked roof is found again by its id: a roof that went before it moves its number.
  history: (state, { undone, change, step, after }, document) =>
    state.kind === 'drawing'
      ? linesWalked(state, undone)
      : inState(state, 'idle', (looking) => {
          const id = looking.roof === null ? undefined : document.roofs[looking.roof]?.id;
          const found = id === undefined ? -1 : after.roofs.findIndex((roof) => roof.id === id);
          const said = { kind: undone ? 'undone' : 'redone', change, step } as const;
          return stay(idle(said, found === -1 ? null : found));
        }),
  pick_roof: (state, { roof, metres }, document) =>
    inState(state, 'idle', () => {
      const name = roofNameOf(document, roof) ?? undefined;
      return stay(idle({ kind: 'roof_picked', roof, metres, name }, roof));
    }),
};

/**
 * The roof step after one event, with the design it acts on. Total: an event that does not fit the
 * state changes nothing.
 */
export function roofStepAfter(
  state: RoofStepState,
  event: RoofStepEvent,
  document: StudioDocument,
): RoofStepOutcome {
  const handle = ON[event.kind] as (
    state: RoofStepState,
    event: RoofStepEvent,
    document: StudioDocument,
  ) => RoofStepOutcome;
  return handle(state, event, document);
}
