import {
  type RodFloor,
  rodMovedBy,
  type SteelStepEvent,
  type SteelStepState,
  type StudioDocument,
  safetyHeightSet,
  safetyRemoved,
} from '@raylinea/domain';
import { firstRodOf } from './steel-rod-of';
import type { SteelRowsMoves } from './steel-rows-moves-view';

/** The acts of the open lightning rod: its foot, its height, and taking it away; each is one Undo step. */
export function steelRodMoves(context: {
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  /** One change, where the reader may make it. */
  readonly commit: (make: (now: StudioDocument) => StudioDocument | null) => boolean;
  readonly document: () => StudioDocument | null;
  /** The floor it may move on. */
  readonly rodFloor: RodFloor;
  /** The rods that stand lower than the panels (`rodsLowOf`): the first of them opens before the others. */
  readonly rodsLow: readonly string[];
}): Pick<SteelRowsMoves, 'rodBy' | 'rodHeight' | 'rodDrop' | 'openRod'> {
  const { state, dispatch, commit } = context;
  const id = state.foot?.kind === 'rod' ? state.foot.id : null;
  return {
    rodBy: (east, north) =>
      commit((now) => (id === null ? now : rodMovedBy(now, id, { east, north }, context.rodFloor))),
    rodHeight: (metres) =>
      commit((now) => (id === null ? now : safetyHeightSet(now, { kind: 'rod', id }, metres))),
    rodDrop: () => {
      if (id !== null && commit((now) => safetyRemoved(now, { kind: 'rod', id })))
        dispatch({ type: 'close' });
    },
    openRod: (picked) => {
      const rod = picked ?? context.rodsLow[0] ?? firstRodOf(context.document());
      if (rod !== null) dispatch({ type: 'open_rod', id: rod });
    },
  };
}
