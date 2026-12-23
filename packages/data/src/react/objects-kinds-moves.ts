import {
  type GroundPoint,
  OBJECT_KIND_FACTS,
  type ObjectKind,
  type ObjectsStepEvent,
  type ObjectsStepState,
  type ObjectTab,
  objectTypesOf,
} from '@raylinea/domain';

/**
 * The + list's moves (frames 2 and 6): open it, a tab, a tile — a water tank asks
 * first where it stands (owner 2026-12-05) — and Change kind for the found thing being checked.
 */
export interface KindsContext {
  readonly state: ObjectsStepState;
  readonly dispatch: (event: ObjectsStepEvent) => void;
  /** Lets go of the glass copies Rows, Mirror or Best spot showed. */
  readonly clearPreview: () => void;
  /** Lets go of where a copy waited for a tap. */
  readonly clearHover: () => void;
  /** `false` when the Roof step could not start drawing (a sheet that would not close). */
  readonly toRoof: (corners: readonly GroundPoint[] | null) => boolean;
  /** Change kind: the found thing being checked is kept as this kind. */
  readonly keepFoundAs: (kind: ObjectKind) => void;
}

export function kindsMoves(context: KindsContext) {
  const { state, dispatch } = context;
  const pickKind = (kind: ObjectKind) => {
    // A stair or lift room is the Roof step's (owner ruling): its tile starts drawing it there.
    if (OBJECT_KIND_FACTS[kind].inRoofStep === true) {
      context.toRoof(null);
      return;
    }
    context.clearHover();
    dispatch({ type: 'pick_kind', kind });
  };
  return {
    openKinds: () => {
      context.clearPreview();
      dispatch({ type: 'open_kinds' });
    },
    changeKind: () => dispatch({ type: 'open_kinds', change: true }),
    tab: (tab: ObjectTab) => dispatch({ type: 'tab', tab }),
    pickKind,
    chooseKind: (kind: ObjectKind) => {
      if (state.types === null && objectTypesOf(kind) !== null) {
        dispatch({ type: 'open_types', kind });
      } else if (state.picked?.kind === 'found') {
        context.keepFoundAs(kind);
      } else {
        pickKind(kind);
      }
    },
    backToKinds: () => dispatch({ type: 'open_types', kind: null }),
  };
}
