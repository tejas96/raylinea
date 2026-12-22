import {
  type CardFacts,
  type CardFrame,
  type CardLine,
  type CardLinePick,
  type CardPick,
  type FormatPack,
  type OwnFrameTaken,
  offerWaits,
  type PickKits,
  type RoofFacts,
  type RoofLineKey,
  type SteelCable,
  type SteelInRoof,
  type StudioDocument,
  type StudioSteel,
  steelHandsTakenBackOn,
  steelPickedOf,
} from '@raylinea/domain';
import {
  FEWER,
  linePickOf,
  linesTaking,
  NOW,
  PICKED,
  type SteelKey,
  tileKey,
} from './steel-card-keys';
import {
  asNowOf,
  type CardLeads,
  keptRowsOf,
  leadsOf,
  picksOver,
  rowsOnLines,
} from './steel-card-leads';
import {
  type CardOwn,
  ownedPicks,
  ownKey,
  ownPickOf,
  ownReadyOf,
  picksApart,
  picksWithOwns,
  steelOwnedOf,
} from './steel-card-owns';

/**
 * The steels of the card (`T-M05-005`): what each tile, *As now*, *Fewer legs* and the picks together
 * are made of, and the one steel the yes writes — all over one base, so what the card shows is what the
 * yes writes. Pure: the card's hook and its yes hand it what they hold.
 */

/** What the card's lines and steels are worked out from. */
export interface CardSource {
  readonly document: StudioDocument | null;
  readonly formats: FormatPack;
  readonly facts: RoofFacts;
  readonly makers: { readonly cable: SteelCable | null; readonly inRoof: SteelInRoof | null };
  /** The company's own frames, each a tile on a line it suits (`steel-card-owns.ts`). */
  readonly owns: readonly OwnFrameTaken[];
  /** Block feet start tied into the slab. */
  readonly tied: boolean;
  /**
   * The legs apart at most set on the card that changes the steel, by the key of the line it was set on
   * (`SteelStepState.spans`); a line with none, each frame's own.
   */
  readonly spans: Readonly<Record<string, number>>;
  /** The lines *Keep the rows I changed* is off on, by key (`SteelStepState.takeBack`). */
  readonly takeBack: Readonly<Record<string, true>>;
}

/** The card's facts besides the design: an Indian subsidy job is where the market asks the wind shield. */
export const cardFactsOf = (source: CardSource, document: StudioDocument): CardFacts => ({
  roofFacts: source.facts,
  kinds: document.panels?.kinds ?? [],
  subsidy: source.formats.steel.shield,
  makers: source.makers,
});

/** What a pick reads besides the market: each row's spacing is the one set on its own roof's line. */
export function pickKitsOf(source: CardSource, lines: readonly CardLine[]): PickKits {
  const spans = new Map(
    lines.flatMap((line) => {
      const metres = source.spans[line.key];
      return metres === undefined ? [] : line.rows.map((row) => [row, metres] as const);
    }),
  );
  return { ...source.makers, tied: source.tied, spans };
}

/** Each line that takes steel with the yes, on its frame now. */
export function cardPicksOf(
  lines: readonly CardLine[],
  picks: Readonly<Record<RoofLineKey, CardFrame>>,
): readonly CardPick[] {
  return linesTaking(lines).flatMap((line) => {
    const ready = linePickOf(line, picks);
    return ready === null ? [] : [{ line, ready }];
  });
}

/**
 * The company frames that suit each line that takes steel, and each one's steel: the line on the
 * frame's kind, then the company's frame under the line's rows. One the line does not offer, or whose
 * hold the line's steel never takes, has no tile.
 */
export function cardOwnsOf(
  document: StudioDocument,
  source: CardSource,
  lines: readonly CardLine[],
): { readonly owns: readonly CardOwn[]; readonly steels: ReadonlyMap<SteelKey, StudioSteel> } {
  const owns: CardOwn[] = [];
  const steels = new Map<SteelKey, StudioSteel>();
  const kits = pickKitsOf(source, lines);
  for (const line of linesTaking(lines)) {
    for (const own of source.owns) {
      const ready = ownReadyOf(own);
      const offered = line.offers.some(
        (offer) => offer.ready === ready && offer.off === null && !offerWaits(offer),
      );
      if (ready === null || !offered) continue;
      const each = { line, own, ready };
      const picked = steelPickedOf(document, source.formats.steel, ownPickOf(each), kits);
      const steel = steelOwnedOf(document, picked, [each]);
      if (steel === null) continue;
      owns.push(each);
      steels.set(ownKey(line.key, own.id), steel);
    }
  }
  return { owns, steels };
}

/**
 * What every steel of the card is made over: the design with the rows of each roof *Keep the rows I
 * changed* is off on taken back, so *As now*, *Fewer legs*, each frame's tile and the picks together are
 * each the steel the yes would write; the design itself where no such row has a change of its own.
 */
export function cardBaseOf(
  document: StudioDocument,
  source: CardSource,
  lines: readonly CardLine[],
): StudioDocument {
  const back = rowsOnLines(lines, source.takeBack);
  return back.size === 0 ? document : steelHandsTakenBackOn(document, (row) => back.has(row));
}

/**
 * The steel the card's yes writes, made over the card's base (`cardBaseOf`) as the card's own steels
 * are: with *As now* the lead (`keep`), or no pick, no company frame and no spacing, the steel as it
 * stands; else each line a person picked a frame on, on that frame, a company frame's copy under the rows
 * of each line it was picked on, and every other line as it stands, at the spacing set on that line
 * alone. `null` where no row takes a frame.
 */
export function cardSteelOf(
  document: StudioDocument,
  source: CardSource,
  lines: readonly CardLine[],
  linePicks: Readonly<Record<RoofLineKey, CardLinePick>>,
  keep: boolean,
): StudioSteel | null {
  const base = cardBaseOf(document, source, lines);
  const { ready: picks, own } = picksApart(linePicks);
  const owned = ownedPicks(cardOwnsOf(base, source, lines).owns, own);
  if (keep || asNowOf(base, source.spans, picks, owned)) return base.steel ?? null;
  return togetherOf(base, source, lines, picks, owned).steel;
}

/**
 * The picks a person made together — over steel that stands, each other line as it stands — each company
 * frame picked put under its own line's rows; and the rows kept as they stand.
 */
function togetherOf(
  document: StudioDocument,
  source: CardSource,
  lines: readonly CardLine[],
  picks: Readonly<Record<RoofLineKey, CardFrame>>,
  owned: readonly CardOwn[],
): { readonly steel: StudioSteel | null; readonly kept: ReadonlySet<string> } {
  const chosen = cardPicksOf(lines, picksWithOwns(picksOver(document, lines, picks), owned));
  const kept = keptRowsOf(document, lines, { picks, owned });
  const steel = steelPickedOf(
    document,
    source.formats.steel,
    chosen,
    pickKitsOf(source, lines),
    kept,
  );
  return { steel: steelOwnedOf(document, steel, owned), kept };
}

/**
 * Each frame of each line that takes steel, for its tile; one line alone shares its pick's steel with the
 * picks together, unless it stands as it is there.
 */
function tilesMade(
  document: StudioDocument,
  source: CardSource,
  lines: readonly CardLine[],
  picks: Readonly<Record<RoofLineKey, CardFrame>>,
  owned: readonly CardOwn[],
  together: { readonly steel: StudioSteel | null; readonly kept: ReadonlySet<string> },
): ReadonlyMap<SteelKey, StudioSteel> {
  const kits = pickKitsOf(source, lines);
  const made = new Map<SteelKey, StudioSteel>();
  const [only, ...more] = cardPicksOf(lines, picksWithOwns(picks, owned));
  const alone =
    more.length === 0 &&
    owned.length === 0 &&
    !only?.line.rows.some((row) => together.kept.has(row));
  for (const line of linesTaking(lines)) {
    for (const offer of line.offers.filter((each) => each.off === null)) {
      const shared = alone && only?.line === line && only.ready === offer.ready;
      const steel = shared
        ? together.steel
        : steelPickedOf(document, source.formats.steel, [{ line, ready: offer.ready }], kits);
      if (steel !== null) made.set(tileKey(line.key, offer.ready), steel);
    }
  }
  return made;
}

/**
 * The steels the card asks the maker for, each over the card's base (`cardBaseOf`): the picks together
 * first — over steel that stands, the steel as it is while nothing is picked — then *Fewer legs*, each
 * frame's tile, each company frame that suits a line, and *As now* last: the design's own steel itself
 * unless a row is taken back, so it is asked once with it.
 */
export function cardOffersOf(
  document: StudioDocument,
  source: CardSource,
  lines: readonly CardLine[],
  picks: Readonly<Record<RoofLineKey, CardFrame>>,
  owned: readonly CardOwn[],
  ownSteels: ReadonlyMap<SteelKey, StudioSteel>,
): { readonly offers: ReadonlyMap<SteelKey, StudioSteel>; readonly leads: CardLeads | null } {
  const over = picksOver(document, lines, picks);
  const together = togetherOf(document, source, lines, picks, owned);
  const asNow = asNowOf(document, source.spans, picks, owned);
  const picked = asNow ? (document.steel ?? null) : together.steel;
  const tiles = new Map(tilesMade(document, source, lines, over, owned, together));
  for (const [key, steel] of ownSteels) tiles.set(key, steel);
  const leads = leadsOf({
    ...{ document, lines, spans: source.spans, picked, together: together.steel, tiles },
    mostM: source.formats.steel.spanM.walkUnder,
    bare: Object.keys(picks).length === 0 && owned.length === 0,
    respaced: (spans) => togetherOf(document, { ...source, spans }, lines, {}, []).steel,
  });
  // *Fewer legs* is the second tile: asked right after the picks together.
  const fewer = leads?.fewer ?? null;
  const now = leads === null ? undefined : document.steel;
  const offers = new Map<SteelKey, StudioSteel>([
    ...(picked === null ? [] : [[PICKED, picked] as const]),
    ...(fewer === null ? [] : [[FEWER, fewer] as const]),
    ...tiles,
    ...(now === undefined ? [] : [[NOW, now] as const]),
  ]);
  return { offers, leads };
}
