import type { StudioDocument } from './document';
import { stairsGuessed } from './roof-stairs';
import { stairsCleared } from './roof-stairs-set';
import {
  idle,
  type RoofStepEvent,
  type RoofStepOutcome,
  type RoofStepState,
  stay,
} from './roof-step-state';

/**
 * The stairs tapped on their mark: those a person placed are picked, and their × shows; the studio's own
 * guess is only said to be one.
 */
export function stairsPicked(
  state: RoofStepState,
  { roof, guess }: Extract<RoofStepEvent, { kind: 'pick_stairs' }>,
): RoofStepOutcome {
  if (state.kind !== 'idle') return stay(state);
  if (guess) return stay(idle({ kind: 'stairs_guess' }, state.roof));
  return stay({ kind: 'idle', roof, picked: null, said: null, stairs: true });
}

/** × on the picked stairs: they go, as one change; a stair room's own guess stands again. */
export function stairsGone(
  state: RoofStepState,
  _event: Extract<RoofStepEvent, { kind: 'remove_stairs' }>,
  document: StudioDocument,
): RoofStepOutcome {
  if (state.kind !== 'idle' || state.stairs !== true) return stay(state);
  const commit = stairsCleared(document);
  const said = { kind: 'stairs_removed', guessed: stairsGuessed(commit) } as const;
  return { state: idle(said, state.roof), commit };
}
