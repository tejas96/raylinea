import {
  type WalkOffer,
  type WalkOfferGroup,
  type WalkOffers,
  walkOfferGroupOf,
} from '@raylinea/domain';
import type { WalkOfferGroupView, WalkOfferLine, WalkOfferView } from './steel-walks-view';

/**
 * The offers as lines: each path that builds something by itself — on a big site,
 * or where some are left out for room, its kind's paths on one line —, and the free paths, which build
 * nothing, on one line last. Each line has its tick.
 */

/** Past this many paths that build something, they are said by kind. */
const LINES_MOST = 8;

function groupOf(
  group: WalkOfferGroup,
  held: readonly { readonly offer: WalkOffer; readonly view: WalkOfferView }[],
  out: number,
): WalkOfferGroupView {
  const narrow = held.flatMap(({ view }) =>
    view.narrow && view.freeM !== null ? [view.freeM] : [],
  );
  return {
    group,
    keys: held.map(({ view }) => view.key),
    out,
    lengthM: held.reduce((sum, { view }) => sum + view.lengthM, 0),
    between: held.length > 0 && held.every(({ view }) => view.why === 'between'),
    narrowM: narrow.length === 0 ? null : Math.min(...narrow),
    noStairs: held.filter(({ view }) => view.noStairs).length,
    ticked: held.length > 0 && held.every(({ view }) => view.ticked),
    first: held[0]?.view ?? null,
  };
}

/** The lines of the offers, in the order they are taken: those that build something, then the free paths. */
export function offerLinesOf(
  offers: WalkOffers,
  views: readonly WalkOfferView[],
): readonly WalkOfferLine[] {
  const held = offers.offers.map((offer, i) => ({
    offer,
    view: views[i] as WalkOfferView,
    group: walkOfferGroupOf(offer.draft),
  }));
  const building = held.filter((one) => one.group !== 'free');
  const kinds = [...new Set(building.map((one) => one.group))];
  const outOf = (group: WalkOfferGroup) => offers.out[group] ?? 0;
  // The way in is always its own line; the rest by kind where there are many, or some are left out.
  const rest = building.filter((one) => one.offer.why !== 'way_in');
  const outKinds = (Object.keys(offers.out) as WalkOfferGroup[]).filter(
    (group) => group !== 'free' && outOf(group) > 0,
  );
  const byKind = rest.length > LINES_MOST || outKinds.length > 0;
  const lines: WalkOfferLine[] = building
    .filter((one) => !byKind || one.offer.why === 'way_in')
    .map(({ view }) => ({ kind: 'one', offer: view }));
  if (byKind) {
    const outOnly = outKinds.filter((group) => !kinds.includes(group));
    for (const kind of [...kinds, ...outOnly]) {
      const ofKind = rest.filter((one) => one.group === kind);
      if (ofKind.length > 0 || outOf(kind) > 0)
        lines.push({ kind: 'group', group: groupOf(kind, ofKind, outOf(kind)) });
    }
  }
  const free = held.filter((one) => one.group === 'free');
  if (free.length > 0 || outOf('free') > 0)
    lines.push({ kind: 'group', group: groupOf('free', free, outOf('free')) });
  return lines;
}
