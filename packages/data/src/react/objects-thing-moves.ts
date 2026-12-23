import {
  type GroundPoint,
  type HandleCorner,
  type ObjectKind,
  type ObjectNumber,
  type ObjectShape,
  type ObjectsStepEvent,
  type ObjectsStepState,
  objectKeepClearOf,
  objectKindOf,
  objectLocked,
  objectNumberReset,
  objectReseated,
  objectResized,
  objectShaped,
  objectSized,
  objectSwitched,
  objectsAdded,
  objectsRemoved,
  objectsSettled,
  objectTurned,
  objectTyped,
  resizedBy,
  type SiteObject,
  type StudioDocument,
  type ThingFrame,
  thingOutline,
} from '@raylinea/domain';
import { aKey } from '../client/creation-key';
import { COPY_GAP_M, derived, type FoundRead, type HeldNumber, turned } from './objects-screen-of';
import type { ObjectShown } from './objects-screen-view';

/** Turn 90°, the bar's own turn (owner 2026-12-05: a thing turns from beside it). */
const QUARTER_TURN_DEG = 90;

/**
 * The picked thing's own acts (frames 10 and 11): Copy, Delete, and the sheet's numbers
 * and switches — a number held on its slider is kept once, one Undo step each.
 */
export interface ThingContext {
  readonly present: () => StudioDocument | null;
  readonly commit: (next: StudioDocument | null) => boolean;
  readonly dispatch: (event: ObjectsStepEvent) => void;
  readonly state: ObjectsStepState;
  /** The placed thing picked, as the design holds it now. */
  readonly picked: () => SiteObject | null;
  readonly removeFound: () => void;
  /** The number held now, set in the same event as the slide: a stepper slides and keeps in one press. */
  readonly held: { readonly current: HeldNumber | null };
  readonly setHeld: (held: HeldNumber | null) => void;
  readonly found: FoundRead;
  /** The things as shown: the picked one's place and size, as the person sees it. */
  readonly shown: readonly ObjectShown[];
  /** Into the Roof step, drawing a roof from these corners, ready for Close shape. */
  /** `false` when the Roof step could not start drawing (a sheet that would not close). */
  readonly toRoof: (corners: readonly GroundPoint[] | null) => boolean;
}

export function thingMoves(context: ThingContext) {
  const { present, commit, dispatch, state, held, setHeld, found } = context;
  const pickedObject = context.picked;
  const withPicked = (next: (doc: StudioDocument, object: SiteObject) => StudioDocument) => {
    const doc = present();
    const object = pickedObject();
    if (doc === null || object === null) return;
    // A change that changes nothing is no Undo step.
    const after = next(doc, object);
    if (after !== doc) commit(after);
  };
  return {
    copy: () => {
      const doc = present();
      const object = pickedObject();
      if (doc === null || object === null) return;
      const step = turned(object.width.metres + COPY_GAP_M, 0, object.turnDeg);
      const { found: _key, ...plain } = object;
      const copy = objectReseated(doc, {
        ...plain,
        id: aKey(),
        at: { east: object.at.east + step.east, north: object.at.north + step.north },
      });
      if (commit(objectsAdded(doc, [copy]))) {
        dispatch({ type: 'placed', id: copy.id, kind: objectKindOf(copy.kind) });
      }
    },
    remove: () => {
      const doc = present();
      const pick = state.picked;
      if (doc === null || pick === null) return;
      if (pick.kind === 'found') {
        context.removeFound();
        return;
      }
      const object = pickedObject();
      if (object === null) return;
      const without = objectsRemoved(doc, [object.id]);
      // A found thing a person removed never comes back when the scan is read again.
      const next = object.found === undefined ? without : objectsSettled(without, [object.found]);
      if (commit(next)) dispatch({ type: 'pick', pick: null });
    },
    openSheet: () => dispatch({ type: 'open_sheet' }),
    openSettings: () => dispatch({ type: 'open_settings' }),
    slide: (number: ObjectNumber, metres: number) => setHeld({ number, metres }),
    slideTurn: (degrees: number) => setHeld({ number: 'turn', degrees }),
    /** A size handle held at this point: the thing as it stood when pressed, and the handle's corner. */
    slideSize: (frame: ThingFrame, corner: HandleCorner | null, at: GroundPoint) =>
      setHeld({ number: 'size', ...resizedBy(frame, corner, at) }),
    dropHeld: () => setHeld(null),
    keep: () => {
      const now = held.current;
      if (now !== null) withPicked((doc, object) => keptOf(doc, object, now));
      setHeld(null);
    },
    set: (number: ObjectNumber, metres: number) =>
      withPicked((doc, object) => objectSized(doc, object.id, number, metres)),
    setTurn: (degrees: number) =>
      withPicked((doc, object) => objectTurned(doc, object.id, degrees)),
    setType: (kind: ObjectKind) => withPicked((doc, object) => objectTyped(doc, object.id, kind)),
    turnQuarter: () =>
      withPicked((doc, object) => objectTurned(doc, object.id, object.turnDeg + QUARTER_TURN_DEG)),
    reset: (number: ObjectNumber) =>
      withPicked((doc, object) => {
        const scan =
          found.kind === 'ready' ? found.value.find((t) => t.key === object.found) : undefined;
        const system = number === 'keepClear' || scan === undefined ? null : derived(scan[number]);
        return objectNumberReset(doc, object.id, number, system);
      }),
    setShape: (shape: ObjectShape) =>
      withPicked((doc, object) => objectShaped(doc, object.id, shape)),
    makeRoof: (): boolean => {
      const doc = present();
      const object = pickedObject();
      const thing = context.shown.find((each) => each.ring === 'picked');
      if (doc === null || object === null || thing === undefined || thing.outline !== null) {
        return false;
      }
      const frame = {
        at: thing.at,
        width: thing.width,
        depth: thing.depth,
        turnDeg: thing.turnDeg,
      };
      // The drawing starts first: a thing is never taken away for a roof that cannot be drawn.
      if (!context.toRoof(thingOutline(frame, thing.roundInPlan))) return false;
      if (!commit(objectsRemoved(doc, [object.id]))) return false;
      dispatch({ type: 'pick', pick: null });
      return true;
    },
    lock: (locked: boolean) => withPicked((doc, object) => objectLocked(doc, object.id, locked)),
    switchTo: (name: Parameters<typeof objectSwitched>[2], on: boolean) =>
      withPicked((doc, object) => objectSwitched(doc, object.id, name, on)),
  };
}

/**
 * The design with what was held kept: a handle's size and middle, a turn, or a number — one let go
 * where it stood keeps nothing, so the size stays who set it.
 */
function keptOf(doc: StudioDocument, object: SiteObject, held: HeldNumber): StudioDocument {
  if (held.number === 'size') {
    const { width, depth, moved } = held;
    const at = { east: object.at.east + moved.east, north: object.at.north + moved.north };
    return objectResized(doc, object.id, { width, depth, at });
  }
  if ('degrees' in held) return objectTurned(doc, object.id, held.degrees);
  const now = held.number === 'keepClear' ? objectKeepClearOf(object) : object[held.number].metres;
  return held.metres === now ? doc : objectSized(doc, object.id, held.number, held.metres);
}
