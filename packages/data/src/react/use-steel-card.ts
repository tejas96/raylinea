'use client';
import {
  type CardFrame,
  type CardLine,
  type CardLinePick,
  cardLinesOf,
  type FormatPack,
  type RoofFacts,
  type RoofLineKey,
  type SteelTiedWhy,
  type StudioDocument,
  type StudioSteel,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { SteelKey } from './steel-card-keys';
import { type CardLeads, picksOver } from './steel-card-leads';
import { type CardOwn, ownedPicks, picksApart } from './steel-card-owns';
import {
  type CardSource,
  cardBaseOf,
  cardFactsOf,
  cardOffersOf,
  cardOwnsOf,
} from './steel-card-steels';
import { type SteelMakers, useSteelMakers } from './use-steel-makers';

/**
 * What the card is worked out from as the step holds it: the design, the market, the makers the company
 * typed (read once the step is in hand for a reader who may change it) and whether feet start tied.
 */
export function useCardSource(input: {
  readonly document: StudioDocument | null;
  readonly formats: FormatPack;
  readonly facts: RoofFacts;
  readonly here: boolean;
  readonly editable: boolean;
  readonly tied: SteelTiedWhy | null;
  readonly spans: Readonly<Record<string, number>>;
  readonly takeBack: Readonly<Record<string, true>>;
}): { readonly source: CardSource; readonly makers: SteelMakers } {
  const { document, formats, facts, tied, spans, takeBack } = input;
  const makers = useSteelMakers(input.here && input.editable, formats.steel);
  const { cable, inRoof, frames: owns } = makers;
  const kits = useMemo(() => ({ cable, inRoof }), [cable, inRoof]);
  const source = useMemo(
    (): CardSource => ({
      ...{ document, formats, facts, makers: kits, owns },
      ...{ tied: tied !== null, spans, takeBack },
    }),
    [document, formats, facts, kits, owns, tied, spans, takeBack],
  );
  return { source, makers };
}

/** What the card holds: its lines, the steels it asks for, and the company frames on its lines. */
export interface SteelCardOffered {
  readonly lines: readonly CardLine[];
  readonly offers: ReadonlyMap<SteelKey, StudioSteel> | null;
  readonly owns: readonly CardOwn[];
  /** The company frames picked, among those that suit their line. */
  readonly owned: readonly CardOwn[];
  /** Each line's frame as the steel is made: over steel that stands, its frame now until one is picked. */
  readonly picks: Readonly<Record<RoofLineKey, CardFrame>>;
  /** Over steel that stands, *As now* and *Fewer legs*; `null` on the first card. */
  readonly leads: CardLeads | null;
  /** `CardLeads.repeats`; none on the first card. */
  readonly repeats: ReadonlySet<SteelKey>;
}

const NO_OWNS: readonly CardOwn[] = [];
const NO_REPEATS: ReadonlySet<SteelKey> = new Set();

/**
 * The card's lines, one a kind of roof, and the steels it asks the maker for: the
 * picks together first, which the 3D draws, then each line's frames and company frames for their
 * tiles; one line alone shares its pick's steel with the picks together. Empty while the card is not
 * shown.
 */
export function useSteelCard(
  source: CardSource & {
    readonly cardShown: boolean;
    readonly picks: Readonly<Record<string, CardLinePick>>;
  },
): SteelCardOffered {
  const { document, cardShown, formats, facts, makers, owns, tied, spans, takeBack } = source;
  const card = useMemo(
    (): CardSource => ({ document, formats, facts, makers, owns, tied, spans, takeBack }),
    [document, formats, facts, makers, owns, tied, spans, takeBack],
  );
  const lines = useMemo(
    () =>
      document === null || !cardShown ? [] : cardLinesOf(document, cardFactsOf(card, document)),
    [document, cardShown, card],
  );
  const { ready: picks, own: ownPicks } = useMemo(
    () => picksApart(lines, source.picks),
    [lines, source.picks],
  );
  // Every steel of the card is the one the yes would write: made over the rows it takes back.
  const base = useMemo(
    () => (document === null || !cardShown ? null : cardBaseOf(document, card, lines)),
    [document, cardShown, card, lines],
  );
  const own = useMemo(
    () => (base === null ? null : cardOwnsOf(base, card, lines)),
    [base, card, lines],
  );
  const owned = useMemo(
    () => (own === null ? NO_OWNS : ownedPicks(own.owns, ownPicks)),
    [own, ownPicks],
  );
  const made = useMemo(
    () =>
      base === null || own === null
        ? null
        : cardOffersOf(base, card, lines, picks, owned, own.steels),
    [base, own, card, lines, picks, owned],
  );
  const over = useMemo(
    () => (document === null ? picks : picksOver(document, lines, picks)),
    [document, lines, picks],
  );
  return {
    lines,
    offers: made?.offers ?? null,
    owns: own?.owns ?? NO_OWNS,
    owned,
    picks: over,
    leads: made?.leads ?? null,
    repeats: made?.leads?.repeats ?? NO_REPEATS,
  };
}
