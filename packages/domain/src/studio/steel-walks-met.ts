import type { GroundPoint } from './ground';
import type { ObjectKind } from './site-objects';
import type { SteelWalk } from './steel-ground';
import { offRing, WALK_MEETS_M, type WalkSite, walkRunsInto } from './steel-walks-site';

/** What a walkway runs into on its roof: a lightning rod of the Panels step, or a thing of the Objects step. */

/** The lightning rods a walkway runs into, by their numbers; `null`: the design's only one. */
export const walkRodsMet = (walk: SteelWalk, site: WalkSite): readonly (number | null)[] =>
  site.things.flatMap(({ on, ring, is }) =>
    is?.by === 'rod' && on === walk.on && walkRunsInto(walk, ring) ? [is.rod] : [],
  );

/** A walkway that ends at a hatch or a door comes out of it: it does not run into it. */
const leadsOutOf = (walk: SteelWalk, ring: readonly GroundPoint[], site: WalkSite): boolean =>
  site.ups.some((up) => up.on === walk.on && up.door && offRing(up.at, ring) <= WALK_MEETS_M) &&
  [walk.line[0], walk.line[walk.line.length - 1]].some(
    (end) => end !== undefined && offRing(end, ring) <= WALK_MEETS_M,
  );

/**
 * The things of the Objects step a walkway runs into, each kind once. A raised one may pass over a thing
 * lower than its deck; a skylight breaks under a foot, which the checker says by itself.
 */
export function walkThingsMet(walk: SteelWalk, site: WalkSite): readonly ObjectKind[] {
  const deckM = walk.heightM?.metres ?? 0;
  const kinds = site.things.flatMap(({ on, ring, is }) =>
    is?.by === 'object' &&
    on === walk.on &&
    is.kind !== 'skylight' &&
    is.topM > deckM &&
    walkRunsInto(walk, is.solid) &&
    !leadsOutOf(walk, ring, site)
      ? [is.kind]
      : [],
  );
  return [...new Set(kinds)];
}
