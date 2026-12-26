import {
  OBJECT_KIND_FACTS,
  type ObjectKind,
  type ObjectsStepEvent,
  type ObjectsStepState,
  type ObjectTab,
  objectTypesOf,
} from '@raylinea/domain';
import type { ToRoof } from './objects-screen-view';

/**
 * The + list's moves: open it, a tab, a tile — a water tank asks
 * first where it stands (owner 2026-12-05) — and Change kind for the found thing being checked.
 */
export interface KindsContext {
  readonly state: ObjectsStepState;
  readonly dispatch: (event: ObjectsStepEvent) => void;
  /** Lets go of the glass copies Rows, Mirror or Best spot showed. */
  readonly clearPreview: () => void;
  /** Lets go of where a copy waited for a tap. */
  readonly clearHover: () => void;
  readonly toRoof: ToRoof;
  /** Change kind: the found thing being checked is kept as this kind. */
  readonly keepFoundAs: (kind: ObjectKind) => void;
}

export function kindsMoves(context: KindsContext) {
  const { state, dispatch } = context;
  const pickKind = (kind: ObjectKind) => {
    // A stair room is the Roof step's: its tile starts drawing it there, and the list closes behind it.
    const { inRoofStep, size } = OBJECT_KIND_FACTS[kind];
    if (inRoofStep === true) {
      context.toRoof(null, {
        as: 'stair_room',
        size: { length: size.width, width: size.depth },
      });
      dispatch({ type: 'close_panel' });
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
