import {
  OBJECT_LINE_KINDS,
  type SizeHandle,
  sizeHandlesAt,
  type ThingFrame,
} from '@raylinea/domain';
import type { ObjectShown } from './objects-screen-view';

/**
 * The picked thing's size handles in the top view (owner 2026-12-05, the POC's corner
 * handles; `sizeHandlesAt`): a thing with a neighbour's outline has none, since the scan sets its
 * shape, nor a thing a person locked. The page draws them where this puts them on the ground, the same points a press is tried
 * at, and a drag on one hands its frame and corner to `slideSize`.
 */
export function objectSizeHandles(
  shown: readonly ObjectShown[],
): { readonly frame: ThingFrame; readonly handles: readonly SizeHandle[] } | null {
  const thing = shown.find((each) => each.ring === 'picked');
  // A pole's depth is its wires' span, set in its sheet: no corner to pull in plan.
  if (thing === undefined || thing.outline !== null || thing.locked) return null;
  if (OBJECT_LINE_KINDS.has(thing.kind)) return null;
  const { at, width, turnDeg, depthShare } = thing;
  // A round thing has one handle, on its rim: its depth follows its width.
  const depth = depthShare === null ? thing.depth : width * depthShare;
  const frame = { at, width, depth, turnDeg };
  return { frame, handles: sizeHandlesAt(frame, depthShare !== null) };
}
