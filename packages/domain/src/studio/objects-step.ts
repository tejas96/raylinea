import type { GroundPoint } from './ground';
import type { ObjectTab } from './object-kind-facts';
import { type ObjectKind, objectTileOf } from './site-objects';

/**
 * The Objects step's own state: what is picked, what is open and what waits for a
 * tap. The document's changes are `objects-edit.ts`'s; this holds only what the screen shows.
 */

/** What is picked: a thing on the design, or a found thing still glass, by the finder's key. */
export type ObjectPick =
  | { readonly kind: 'placed'; readonly id: string }
  | { readonly kind: 'found'; readonly key: string };

/**
 * The one part open beside the model: the + list, the Objects list, a picked thing's sheet — its
 * Size (`sheet`) or its Settings, the POC's two — or its rows, or the box that types a gap to a side.
 */
export type ObjectsPanel = 'kinds' | 'list' | 'sheet' | 'settings' | 'rows' | 'length';

/**
 * A job in hand that waits for a tap or a choice: placing a kind, mirroring or the best spot.
 * Measure is the studio's own, in every step (`measure.ts`).
 */
export type ObjectsJob =
  | { readonly kind: 'placing'; readonly what: ObjectKind }
  /** `tap`: where the last tap meant a line, on the map; absent until there is one. */
  | { readonly kind: 'mirror'; readonly tap?: GroundPoint }
  | { readonly kind: 'best' };

/** What the foot says of an act just refused: the thing dragged is locked, or its copy has no room. */
export type ObjectSaid = 'locked' | 'no_copy';

export interface ObjectsStepState {
  readonly picked: ObjectPick | null;
  readonly panel: ObjectsPanel | null;
  readonly job: ObjectsJob | null;
  readonly tab: ObjectTab;
  /** The kind whose type the + list asks (a water tank's); `null` shows the kinds. */
  readonly types: ObjectKind | null;
  /** The tiles placed last, newest first — a tank of any type as the one Water tank: shown first. */
  readonly recent: readonly ObjectKind[];
  /** Check one by one runs: an answer goes on to the next find by itself. */
  readonly checking: boolean;
  /** The Found note was closed, or its check runs: it is not shown again. */
  readonly foundSeen: boolean;
  /** The gap the length box types: its side, by its place in the thing's sides, and its length. */
  readonly length: { readonly side: number; readonly metres: number } | null;
  /** The things are hidden from the plan and the 3D view (the POC's Hide): the roof alone shows. */
  readonly hidden: boolean;
  /** The roofs' edge lengths show (the POC's Dims). */
  readonly lengths: boolean;
  /** An act just refused, which the foot says until the next act; `null` with none. */
  readonly said: ObjectSaid | null;
}

export const OBJECTS_STEP_START: ObjectsStepState = {
  picked: null,
  panel: null,
  job: null,
  tab: 'roof',
  types: null,
  recent: [],
  checking: false,
  foundSeen: false,
  length: null,
  hidden: false,
  lengths: false,
  said: null,
};

/** How many kinds the + list keeps as last used. */
const RECENT_MAX = 3;

export type ObjectsStepEvent =
  /** The + list; `change`: Change kind for the found thing being checked, which stays picked. */
  | { readonly type: 'open_kinds'; readonly change?: boolean }
  | { readonly type: 'open_list' }
  | { readonly type: 'open_sheet' }
  | { readonly type: 'open_settings' }
  | { readonly type: 'open_rows' }
  /** A tap on a length: its box types the gap; the job in hand and the thing picked stay. */
  | { readonly type: 'open_length'; readonly side: number; readonly metres: number }
  | { readonly type: 'close_panel' }
  | { readonly type: 'tab'; readonly tab: ObjectTab }
  /** The + list asks this kind's type; `null` goes back to the kinds. */
  | { readonly type: 'open_types'; readonly kind: ObjectKind | null }
  | { readonly type: 'pick_kind'; readonly kind: ObjectKind }
  | { readonly type: 'placed'; readonly id: string; readonly kind: ObjectKind }
  | { readonly type: 'pick'; readonly pick: ObjectPick | null }
  | { readonly type: 'start'; readonly job: 'mirror' | 'best' }
  /** Mirror's tap, on the map; `null` where it met no roof and no ground. */
  | { readonly type: 'mirror_tap'; readonly at: GroundPoint | null }
  | { readonly type: 'stop' }
  /** Check one by one starts, or ends with nothing left to answer. */
  | { readonly type: 'check'; readonly on: boolean }
  | { readonly type: 'found_seen' }
  /** Hide or show the things; hidden, nothing is picked or in hand. */
  | { readonly type: 'toggle_hidden' }
  /**
   * LiDAR opened: it holds only the step's own looking acts, so the job and the panel in hand close
   * and the things show; the pick and Check one by one stay.
   */
  | { readonly type: 'lidar_opened' }
  /** Show or hide the roofs' edge lengths. */
  | { readonly type: 'toggle_lengths' }
  /** An act was refused, and why; `null` once the design changed since. */
  | { readonly type: 'say'; readonly what: ObjectSaid | null }
  /** The step left: nothing is picked or open. A check with a find in hand is kept, to go on from. */
  | { readonly type: 'reset' };

/** The panels: the + list, the Objects list, a picked thing's sheet or rows, and their tab. */
function panelAfter(state: ObjectsStepState, event: ObjectsStepEvent): ObjectsStepState | null {
  switch (event.type) {
    case 'open_kinds':
      return event.change === true
        ? { ...state, panel: 'kinds', job: null, types: null }
        : {
            ...{ ...state, panel: 'kinds', job: null, types: null },
            ...{ picked: null, checking: false },
          };
    case 'open_list':
      return { ...state, panel: 'list', job: null };
    case 'open_sheet':
      return state.picked?.kind === 'placed' ? { ...state, panel: 'sheet' } : state;
    case 'open_settings':
      return state.picked?.kind === 'placed' ? { ...state, panel: 'settings' } : state;
    case 'open_rows':
      return state.picked?.kind === 'placed' ? { ...state, panel: 'rows', job: null } : state;
    case 'open_length':
      return { ...state, panel: 'length', length: { side: event.side, metres: event.metres } };
    case 'close_panel':
      return state.panel === null ? state : { ...state, panel: null, length: null };
    case 'tab':
      return { ...state, tab: event.tab, types: null };
    case 'open_types':
      return state.panel === 'kinds' ? { ...state, types: event.kind } : state;
    default:
      return null;
  }
}

/** The state after an event; the same state when nothing changes. */
export function objectsStepAfter(
  state: ObjectsStepState,
  event: ObjectsStepEvent,
): ObjectsStepState {
  // Any next act takes the note away. Its × takes only this note, and leaves the Found note unanswered.
  if (event.type === 'say')
    return state.said === event.what ? state : { ...state, said: event.what };
  if (state.said !== null && event.type === 'found_seen') return { ...state, said: null };
  const after = stepAfter(state, event);
  const next = after.said === null ? after : { ...after, said: null };
  // The + list's type question lasts only while the list is open.
  return next.panel === 'kinds' || next.types === null ? next : { ...next, types: null };
}

/** The view's own tools — Hide and the edge lengths — which change nothing on the design. */
function viewAfter(state: ObjectsStepState, event: ObjectsStepEvent): ObjectsStepState | null {
  switch (event.type) {
    case 'toggle_hidden':
      return state.hidden
        ? { ...state, hidden: false }
        : {
            ...state,
            hidden: true,
            picked: null,
            panel: null,
            job: null,
            checking: false,
          };
    case 'toggle_lengths':
      return { ...state, lengths: !state.lengths };
    case 'lidar_opened':
      return state.job === null && state.panel === null && !state.hidden
        ? state
        : { ...state, job: null, panel: null, length: null, hidden: false };
    default:
      return null;
  }
}

/** Mirror and Best spot: started for the thing picked, Mirror's tap, and any job in hand stopped. */
function jobAfter(state: ObjectsStepState, event: ObjectsStepEvent): ObjectsStepState | null {
  switch (event.type) {
    case 'start':
      return state.picked?.kind === 'placed'
        ? { ...state, job: { kind: event.job }, panel: null }
        : state;
    case 'mirror_tap':
      if (state.job?.kind !== 'mirror') return state;
      return { ...state, job: { kind: 'mirror', ...(event.at === null ? {} : { tap: event.at }) } };
    case 'stop':
      return state.job === null ? state : { ...state, job: null };
    default:
      return null;
  }
}

function stepAfter(state: ObjectsStepState, event: ObjectsStepEvent): ObjectsStepState {
  const own = panelAfter(state, event) ?? viewAfter(state, event) ?? jobAfter(state, event);
  if (own !== null) return own;
  switch (event.type) {
    case 'pick_kind':
      // A kind picked closes the list and waits for the tap that places it (3 taps: +, kind, place).
      return {
        ...state,
        panel: null,
        job: { kind: 'placing', what: event.kind },
        picked: null,
        hidden: false,
      };
    case 'placed': {
      const tile = objectTileOf(event.kind);
      const recent = [tile, ...state.recent.filter((kind) => kind !== tile)];
      return {
        ...state,
        job: null,
        picked: { kind: 'placed', id: event.id },
        recent: recent.slice(0, RECENT_MAX),
      };
    }
    case 'pick':
      // A thing picked from the list shows the things again.
      return {
        ...state,
        picked: event.pick,
        job: null,
        panel: state.panel === 'list' ? 'list' : null,
        hidden: event.pick === null ? state.hidden : false,
      };
    case 'check':
      // Ended, every find is answered: one that Undo brings back is told of again.
      return { ...state, checking: event.on, foundSeen: event.on, panel: null, job: null };
    case 'found_seen':
      return state.foundSeen ? state : { ...state, foundSeen: true };
    default:
      return {
        ...OBJECTS_STEP_START,
        tab: state.tab,
        recent: state.recent,
        foundSeen: state.foundSeen,
        lengths: state.lengths,
        // Left with a find in hand, the check goes on from it once the step is back.
        checking: state.checking && state.picked?.kind === 'found',
      };
  }
}
