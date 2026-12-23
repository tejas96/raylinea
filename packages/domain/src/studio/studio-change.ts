import type { Roof, StudioDocument } from './document';
import { placesShownOf } from './picture-places';

/**
 * What one change to a design did, as a person would name it — so Undo and Redo say what they
 * took back or made again. `other`: nothing a person sees changed.
 */
export const STUDIO_CHANGES = [
  'roof_added',
  'roof_deleted',
  'picture',
  'size',
  'height',
  'shape',
  'other',
] as const;
export type StudioChange = (typeof STUDIO_CHANGES)[number];

const sameHeight = (a: Roof, b: Roof) =>
  a.height?.metres === b.height?.metres && a.height?.setBy === b.height?.setBy;

/** The change from `before` to `after`: the biggest one first, as the person would name it. */
export function studioChangeOf(before: StudioDocument, after: StudioDocument): StudioChange {
  if (after.roofs.length > before.roofs.length) return 'roof_added';
  if (after.roofs.length < before.roofs.length) return 'roof_deleted';
  // Sky to its straight-down view keeps `picture`: the places shown say it changed.
  if (after.picture !== before.picture || placesShownOf(after) !== placesShownOf(before)) {
    return 'picture';
  }
  if (after.pictureScale !== before.pictureScale) return 'size';
  const pairs = after.roofs.map((roof, i) => [before.roofs[i] as Roof, roof] as const);
  // Named by what the person did: a shape changed may bring a new height read for it, never the
  // other way round.
  if (pairs.some(([was, now]) => was.corners !== now.corners || was.edges !== now.edges)) {
    return 'shape';
  }
  if (pairs.some(([was, now]) => !sameHeight(was, now))) return 'height';
  return 'other';
}
