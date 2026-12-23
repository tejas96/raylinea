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
import { objectOfFound } from './objects-screen-of';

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
  /** Check one by one's total, fixed when it starts. */
  readonly setCheckTotal: (total: number) => void;
}

export function foundMoves(context: FoundContext) {
  const { present, commit, dispatch, state, offered, setCheckTotal } = context;
  /** Check one by one goes on to the next found thing, or ends with none left. */
  const nextInCheck = (answered: string) => {
    if (state.checking === null) {
      dispatch({ type: 'pick', pick: null });
      return;
    }
    const rest = offered.filter((thing) => thing.key !== answered);
    const next = rest[Math.min(state.checking, rest.length - 1)];
    if (next === undefined) {
      dispatch({ type: 'check', at: null });
      dispatch({ type: 'pick', pick: null });
      return;
    }
    dispatch({ type: 'pick', pick: { kind: 'found', key: next.key } });
  };
  const keepFoundAs = (kind?: ObjectKind) => {
    const doc = present();
    const pick = state.picked;
    if (doc === null || pick?.kind !== 'found') return;
    const thing = offered.find((t) => t.key === pick.key);
    if (thing === undefined || OBJECT_KIND_FACTS[kind ?? thing.kind].inRoofStep === true) return;
    if (commit(objectsAdded(doc, [objectOfFound(thing, kind)]))) nextInCheck(thing.key);
  };
  return {
    addAll: () => {
      const doc = present();
      if (doc === null) return;
      const real = offered.filter((thing) => OBJECT_KIND_FACTS[thing.kind].inRoofStep !== true);
      if (
        commit(
          objectsAdded(
            doc,
            real.map((thing) => objectOfFound(thing)),
          ),
        )
      ) {
        dispatch({ type: 'found_seen' });
      }
    },
    checkOneByOne: () => {
      const first = offered[0];
      setCheckTotal(offered.length);
      dispatch({ type: 'check', at: 0 });
      if (first !== undefined) dispatch({ type: 'pick', pick: { kind: 'found', key: first.key } });
    },
    keepFound: () => keepFoundAs(),
    keepFoundAs: (kind: ObjectKind) => keepFoundAs(kind),
    removeFound: () => {
      const doc = present();
      const pick = state.picked;
      if (doc === null || pick?.kind !== 'found') return;
      if (commit(objectsSettled(doc, [pick.key]))) nextInCheck(pick.key);
    },
  };
}
