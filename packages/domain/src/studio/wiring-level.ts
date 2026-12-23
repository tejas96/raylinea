import { type PanelAt, panelKey } from './wiring-runs';
import { HAIR_M, lengthOfWalk, placeInString, type WiringSite, withPanel } from './wiring-site';

/**
 * Strings brought to one length (`T-M05-006`): a string that is too short takes one panel at a time,
 * always the one that costs the least cable, until each has as many as it should.
 */

/** Some strings on their way to one length, and the panels on none of them. */
export interface Level {
  readonly lists: readonly (readonly PanelAt[])[];
  readonly spare: readonly PanelAt[];
}

/** An end that a string of the right length may give, and the spare panel it takes back for it. */
interface Refill {
  readonly end: PanelAt;
  readonly takes: PanelAt;
  readonly moreM: number;
  readonly list: () => readonly PanelAt[];
}

/** The strings while panels are given: what is given changes it. */
interface Work {
  readonly lists: (readonly PanelAt[])[];
  readonly spare: Map<string, PanelAt>;
  readonly length: number;
  readonly site: WiringSite;
  /** By a string's place in the list: worked out once, and again when it or a panel it takes is gone. */
  readonly refills: Map<number, readonly Refill[]>;
}

/** One way to give a string a panel more, and the metres of cable it adds. */
interface Offer {
  readonly moreM: number;
  /** The strings it changes, by their place in the list. */
  readonly changes: readonly number[];
  /** The panel it takes from the ones on no string. */
  readonly takes?: PanelAt;
  readonly lists: () => readonly (readonly PanelAt[])[];
}

function cheapest<Way extends { readonly moreM: number }>(ways: Iterable<Way | null>): Way | null {
  let best: Way | null = null;
  for (const way of ways) {
    if (way !== null && (best === null || way.moreM < best.moreM - HAIR_M)) best = way;
  }
  return best;
}

const without = (list: readonly PanelAt[], panel: PanelAt): readonly PanelAt[] =>
  list.filter((each) => each.row !== panel.row || each.cell !== panel.cell);

/** The two ends of a string: the panels it can give with no hole in it. */
const endsOf = (list: readonly PanelAt[]): readonly PanelAt[] =>
  [list[0], list.at(-1)].flatMap((end) => end ?? []);

/** What a string of the right length may give: each of its ends, for the spare panel that costs it least. */
function refillsOf({ lists, spare, length, site, refills }: Work, from: number): readonly Refill[] {
  const known = refills.get(from);
  if (known !== undefined) return known;
  const list = lists[from] ?? [];
  const found = endsOf(list.length === length ? list : []).flatMap((end) => {
    const rest = without(list, end);
    const lessM = lengthOfWalk(list, site) - lengthOfWalk(rest, site);
    const ways = [...spare.values()].map(
      (takes): Refill => ({
        end,
        takes,
        moreM: placeInString(rest, takes, site).moreM - lessM,
        list: () => withPanel(rest, takes, site),
      }),
    );
    return cheapest(ways) ?? [];
  });
  refills.set(from, found);
  return found;
}

/** A spare panel for the string at `to` as it lies. */
function* spareOffers({ lists, spare, site }: Work, to: number): Generator<Offer> {
  const short = lists[to] ?? [];
  for (const panel of spare.values()) {
    yield {
      moreM: placeInString(short, panel, site).moreM,
      changes: [to],
      takes: panel,
      lists: () => [withPanel(short, panel, site)],
    };
  }
}

/**
 * The end of a string among `from` for the string at `to`: of a longer one, or of one of the right length
 * that takes a spare panel back for it. So a row made longer at its far end moves each string along by a
 * panel, and none gets one from across the roof.
 */
function* endOffers(work: Work, to: number, from: Iterable<number>): Generator<Offer> {
  const { lists, length, site } = work;
  const short = lists[to] ?? [];
  for (const each of from) {
    const list = lists[each] ?? [];
    for (const end of endsOf(list.length > length ? list : [])) {
      yield {
        moreM: placeInString(short, end, site).moreM,
        changes: [each, to],
        lists: () => [without(list, end), withPanel(short, end, site)],
      };
    }
    for (const { end, takes, moreM, list: refilled } of refillsOf(work, each)) {
      yield {
        moreM: placeInString(short, end, site).moreM + moreM,
        changes: [each, to],
        takes,
        lists: () => [refilled(), withPanel(short, end, site)],
      };
    }
  }
}

/** The cheapest panel for the string at `to`; `null` where nothing is left to give it. */
const offerFor = (work: Work, to: number): Offer | null =>
  cheapest([cheapest(spareOffers(work, to)), cheapest(endOffers(work, to, work.lists.keys()))]);

/** An offer stands while neither the strings it changes nor the panel it takes went to another. */
const stands = (offer: Offer, taken: Offer): boolean =>
  !offer.changes.some((each) => taken.changes.includes(each)) &&
  (offer.takes === undefined ||
    taken.takes === undefined ||
    panelKey(offer.takes) !== panelKey(taken.takes));

/** Takes an offer: its strings and its panel change, and what was worked out of them goes. */
function took(work: Work, { changes, takes, lists }: Offer): void {
  const now = lists();
  for (const [i, each] of changes.entries()) {
    work.lists[each] = now[i] ?? [];
    work.refills.delete(each);
  }
  if (takes === undefined) return;
  const gone = panelKey(takes);
  work.spare.delete(gone);
  for (const [from, refills] of work.refills) {
    if (refills.some((refill) => panelKey(refill.takes) === gone)) work.refills.delete(from);
  }
}

/** The offers of the strings still too short, once one was taken: worked out again only where it is needed. */
function offersNext(
  work: Work,
  offers: ReadonlyMap<number, Offer | null>,
  taken: Offer,
): Map<number, Offer | null> {
  const next = new Map<number, Offer | null>();
  for (const [to, offer] of offers) {
    if ((work.lists[to] ?? []).length >= work.length) continue;
    const kept = offer !== null && stands(offer, taken);
    // Only the strings that changed since may give one for less than the offer kept.
    const now = kept
      ? cheapest([offer, ...endOffers(work, to, taken.changes)])
      : offerFor(work, to);
    next.set(to, now);
  }
  return next;
}

/** The strings at `length` panels each, with the spare ones taken in; the panels that are over stay spare. */
export function levelled(start: Level, length: number, site: WiringSite): Level {
  const spare = new Map(start.spare.map((panel) => [panelKey(panel), panel]));
  const work: Work = { lists: [...start.lists], spare, length, site, refills: new Map() };
  let offers = new Map(
    work.lists.flatMap((list, to) => (list.length < length ? [[to, offerFor(work, to)]] : [])),
  );
  for (let best = cheapest(offers.values()); best !== null; best = cheapest(offers.values())) {
    took(work, best);
    offers = offersNext(work, offers, best);
  }
  return {
    lists: work.lists.map((list) => list.slice(0, length)),
    spare: [...spare.values(), ...work.lists.flatMap((list) => list.slice(length))],
  };
}
