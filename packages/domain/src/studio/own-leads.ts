import type { ModelPoint } from './roof-scene';

/** A panel's own two leads reach a neighbour whose middle stands this near. */
const REACH_M = 2.5;
/** Past so many places along the row one stands out between them. */
const BESIDE_PLACES = 1.5;

/**
 * Whether two panels of one row are joined by their own leads (`T-M05-006`): they stand beside each other.
 * Over a place with no panel nothing holds a lead, so a cable goes along the frame there.
 */
export function joinedByLeads(
  from: ModelPoint,
  to: ModelPoint,
  /** The way along the row, and from one place to the next. */
  { along, pitchM }: { readonly along: ModelPoint; readonly pitchM: number },
): boolean {
  const way = { east: to.east - from.east, north: to.north - from.north, up: to.up - from.up };
  if (Math.hypot(way.east, way.north, way.up) >= REACH_M) return false;
  const by = way.east * along.east + way.north * along.north + way.up * along.up;
  return Math.abs(by) < pitchM * BESIDE_PLACES;
}
