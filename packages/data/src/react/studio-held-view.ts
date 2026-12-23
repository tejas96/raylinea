import type { GroundBox, ObjectsStepState, RoofStepState, RoofsPanel } from '@raylinea/domain';
import { useMemo } from 'react';
import { useSameData } from './same-data';

/** The view held still: the bars may change, and the map stays while `clear` is not covered. */
export interface HeldView {
  /** The ground the bars must leave in sight, or the view moves; `null` with nothing drawn. */
  readonly clear: GroundBox | null;
}

/**
 * Whether the view stays where it is as the bars change. While a roof is drawn the
 * map never moves for a bar's message coming or going — not even with a corner off a zoomed-in
 * screen or under a bar — or the next corner lands off the spot the person aimed at; they move
 * the map themselves. Nor does it move under a corner or a roof in a drag. A roof's sheet never
 * moves the view either (A6): the camera keeps its roof out from under the sheet by the smallest
 * move; so does a picked thing's sheet, for its thing. Roofs and the picker keep the person's own
 * view while the roofs stay clear. `null`: the view settles in the middle of the room.
 */
export function heldViewOf(
  fit: GroundBox | null,
  step: RoofStepState,
  /** Roofs or the material picker, open at the foot or not. */
  panel: RoofsPanel,
  /** A roof's sheet is open. */
  sheetOpen: boolean,
): HeldView | null {
  const held = step.kind === 'drawing' || step.kind === 'dragging';
  if (held || sheetOpen) return { clear: null };
  return panel.open === 'none' ? null : { clear: fit };
}

/**
 * `heldViewOf`, the same object while nothing it reads changed. `objects`: the Objects step's state
 * while it is in hand, whose thing's sheet holds the view as a roof's does.
 */
export function useHeldView(
  fit: GroundBox | null,
  step: RoofStepState,
  panel: RoofsPanel,
  roofSheet: boolean,
  objects: ObjectsStepState | null,
): HeldView | null {
  const sheetOpen = roofSheet || objects?.panel === 'sheet' || objects?.panel === 'settings';
  return useSameData(
    useMemo(() => heldViewOf(fit, step, panel, sheetOpen), [fit, step, panel, sheetOpen]),
  );
}
