import {
  type FoundObject,
  OBJECT_KIND_FACTS,
  type ObjectKind,
  type ObjectsStepEvent,
  type ObjectsStepState,
  objectsAdded,
  objectsSettled,
  type StudioDocument,
} from '@raylinea/domain';
import { objectOfFound, outlineOfFound } from './objects-screen-of';
import type { ToRoof } from './objects-screen-view';

/**
 * The found things' acts (frames 1 to 4): Add all, Check one by one with Keep, Remove
 * and Change kind, each going on to the next by itself. A removed find is remembered, so it never
 * comes back when the scan is read again.
 */
export interface FoundContext {
  readonly present: () => StudioDocument | null;
  readonly commit: (next: StudioDocument | null) => boolean;
  readonly dispatch: (event: ObjectsStepEvent) => void;
  readonly state: ObjectsStepState;
  readonly offered: readonly FoundObject[];
  readonly toRoof: ToRoof;
  /** Check one by one's total, fixed when it starts. */
  readonly setCheckTotal: (total: number) => void;
}

/** Check one by one goes to the first find still to answer, or ends with none left. */
export function checkGoesOn(
  left: readonly FoundObject[],
  dispatch: (event: ObjectsStepEvent) => void,
): void {
  const [next] = left;
  if (next === undefined) dispatch({ type: 'check', on: false });
  dispatch({ type: 'pick', pick: next === undefined ? null : { kind: 'found', key: next.key } });
}

export function foundMoves(context: FoundContext) {
  const { present, commit, dispatch, state, offered, setCheckTotal } = context;
  /** A find answered: the check goes on; one picked by itself is let go. */
  const answered = (key: string) => {
    if (!state.checking) dispatch({ type: 'pick', pick: null });
    else
      checkGoesOn(
        offered.filter((thing) => thing.key !== key),
        dispatch,
      );
  };
  /** A find that is part of the roof is drawn there from its outline: closed, it is answered. */
  const drawInRoof = (thing: FoundObject) => {
    context.toRoof(outlineOfFound(thing), { as: 'stair_room', find: thing.key });
    dispatch({ type: 'close_panel' });
  };
  const keepFoundAs = (kind?: ObjectKind) => {
    const doc = present();
    const pick = state.picked;
    if (doc === null || pick?.kind !== 'found') return;
    const thing = offered.find((t) => t.key === pick.key);
    if (thing === undefined) return;
    if (OBJECT_KIND_FACTS[kind ?? thing.kind].inRoofStep === true) {
      drawInRoof(thing);
      return;
    }
    if (commit(objectsAdded(doc, [objectOfFound(thing, kind)]))) answered(thing.key);
  };
  return {
    addAll: () => {
      const doc = present();
      if (doc === null) return;
      const real = offered.filter((thing) => OBJECT_KIND_FACTS[thing.kind].inRoofStep !== true);
      // The note goes with the finds, and Undo brings both back.
      commit(
        objectsAdded(
          doc,
          real.map((thing) => objectOfFound(thing)),
        ),
      );
    },
    checkOneByOne: () => {
      setCheckTotal(offered.length);
      dispatch({ type: 'check', on: true });
      checkGoesOn(offered, dispatch);
    },
    keepFound: () => keepFoundAs(),
    // Go to Roof: a found stair room is drawn there from its outline, ready to add.
    toRoof: () => {
      const pick = state.picked;
      const thing = pick?.kind === 'found' ? offered.find((t) => t.key === pick.key) : undefined;
      if (thing === undefined) context.toRoof(null, { as: 'stair_room' });
      else drawInRoof(thing);
    },
    keepFoundAs: (kind: ObjectKind) => keepFoundAs(kind),
    removeFound: () => {
      const doc = present();
      const pick = state.picked;
      if (doc === null || pick?.kind !== 'found') return;
      if (commit(objectsSettled(doc, [pick.key]))) answered(pick.key);
    },
  };
}
