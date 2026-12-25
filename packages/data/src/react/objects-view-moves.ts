import { type ObjectsStepEvent, roofNameOf, type StudioDocument } from '@raylinea/domain';
import type { ObjectShown, ObjectStands } from './objects-screen-view';

/**
 * The Objects step's view tools (owner 2026-12-05, the POC's Hide and Dims): they change nothing
 * on the design, so none is an Undo step. Measure is the studio's own (`use-studio-measure.ts`).
 */
export function viewMoves({ dispatch }: { dispatch: (event: ObjectsStepEvent) => void }) {
  return {
    toggleHidden: () => dispatch({ type: 'toggle_hidden' }),
    toggleLengths: () => dispatch({ type: 'toggle_lengths' }),
  };
}

/**
 * Where the copy waiting to be placed stands, else the picked thing, as the scene draws it: its roof,
 * its base over the ground, and its top.
 */
export function standsOf(
  shown: readonly ObjectShown[],
  document: StudioDocument | null,
): ObjectStands | null {
  const thing =
    shown.find((each) => each.id === 'ghost') ?? shown.find((each) => each.ring === 'picked');
  if (thing === undefined || document === null) return null;
  const roof = thing.roof === null ? null : roofNameOf(document, thing.roof);
  return { roof, baseM: thing.footM, topM: thing.footM + thing.height };
}
