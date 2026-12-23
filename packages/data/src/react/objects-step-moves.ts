import {
  type FoundObject,
  type GroundPoint,
  type ObjectsStepEvent,
  type ObjectsStepState,
  objectSpotAt,
  type RoofScene,
  type SightAt,
  type StudioDocument,
} from '@raylinea/domain';
import { hitOf } from './objects-hits';
import { outlineOfFound } from './objects-screen-of';
import type { ObjectShown } from './objects-screen-view';
import type { PointerScale } from './roof-step-view';
import type { BumpReader } from './use-found-objects';

/**
 * The Objects step's own moves: out of the step, its panels, a tap on the
 * model routed to the job in hand, a pick, Go to Roof and the note's close.
 */
export interface StepContext {
  readonly state: ObjectsStepState;
  readonly dispatch: (event: ObjectsStepEvent) => void;
  readonly here: boolean;
  readonly editable: boolean;
  readonly scene: RoofScene;
  readonly shown: readonly ObjectShown[];
  readonly offered: readonly FoundObject[];
  readonly present: () => StudioDocument | null;
  /** Lets go of the glass copies Rows, Mirror or Best spot showed. */
  readonly clearPreview: () => void;
  readonly clearHover: () => void;
  readonly setBump: (bump: FoundObject) => void;
  readonly clearFull: () => void;
  readonly bumpAt: BumpReader | null;
  readonly toRoof: (corners: readonly GroundPoint[] | null) => boolean;
  readonly closeFull: () => void;
  /** The job in hand's own tap: a kind placed, Mirror's line. */
  readonly placeAt: (doc: StudioDocument, sight: SightAt, scale?: PointerScale) => void;
  readonly mirrorAt: (sight: SightAt) => void;
}

export function stepMoves(context: StepContext) {
  const { state, dispatch, here, editable, scene, offered, present, clearPreview } = context;
  /** The bump the scan shows raised on a roof under a tap; `null` off the roofs or with none. */
  const bumpUnder = (sight: SightAt): FoundObject | null => {
    const spot = context.bumpAt === null ? null : objectSpotAt(scene, sight);
    return spot === null || spot.roof === null
      ? null
      : (context.bumpAt?.(spot.at, spot.roof) ?? null);
  };
  /** A tap with nothing in hand: the thing it meets, else the bump the scan shows there, picked. */
  const pickAt = (sight: SightAt) => {
    clearPreview();
    const hit = hitOf(context.shown, sight);
    const named = hit === null && editable ? bumpUnder(sight) : null;
    if (named !== null) context.setBump(named);
    dispatch({ type: 'pick', pick: named === null ? hit : { kind: 'found', key: named.key } });
  };
  return {
    leave: () => {
      context.clearHover();
      clearPreview();
      dispatch({ type: 'reset' });
    },
    openList: () => {
      clearPreview();
      dispatch({ type: 'open_list' });
    },
    closePanel: () => {
      clearPreview();
      dispatch({ type: 'close_panel' });
    },
    stop: () => {
      context.clearHover();
      clearPreview();
      dispatch({ type: 'stop' });
    },
    // The phone's back and Esc, before what is open over the studio: the panel, the job, the pick.
    back: () => {
      if (!here) return false;
      if (state.panel !== null) {
        clearPreview();
        dispatch({ type: 'close_panel' });
      } else if (state.job !== null) {
        context.clearHover();
        clearPreview();
        dispatch({ type: 'stop' });
      } else if (state.picked !== null) {
        clearPreview();
        dispatch({ type: 'pick', pick: null });
      } else return false;
      return true;
    },
    lidarOpened: () => {
      context.clearHover();
      clearPreview();
      dispatch({ type: 'lidar_opened' });
    },
    tapAt: (sight: SightAt, scale?: PointerScale) => {
      if (!here) return false;
      const doc = present();
      if (doc === null) return true;
      if (state.job?.kind === 'placing' && editable) context.placeAt(doc, sight, scale);
      else if (state.job?.kind === 'mirror') context.mirrorAt(sight);
      else pickAt(sight);
      return true;
    },
    // Go to Roof: a found stair or lift room is drawn there from its outline, ready to add.
    toRoof: () => {
      const pick = state.picked;
      const thing = pick?.kind === 'found' ? offered.find((t) => t.key === pick.key) : undefined;
      context.toRoof(thing === undefined ? null : outlineOfFound(thing));
    },
    pick: (id: string | null) => {
      clearPreview();
      dispatch({ type: 'pick', pick: id === null ? null : { kind: 'placed', id } });
    },
    closeNote: () => {
      context.clearFull();
      context.closeFull();
      dispatch({ type: 'found_seen' });
    },
  };
}
