'use client';
import {
  type CardLine,
  type FormatPack,
  type RoofFacts,
  type SteelTiedWhy,
  type StudioDocument,
  type StudioSteel,
  steelRowsHeld,
} from '@raylinea/domain';
import type { SteelAnswer, SteelAsk } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { STANDING, type SteelKey } from './steel-card-keys';
import { type SteelFigures, steelFiguresOf } from './steel-shown';
import {
  type SteelGot,
  type SteelNear,
  type SteelRead,
  type SteelReads,
  type SteelStandIn,
  useSteelReads,
} from './use-steel-reads';

export interface StepSteels {
  /** The steels the card would write, by key; `null` while the card is not shown. */
  readonly offers: ReadonlyMap<SteelKey, StudioSteel> | null;
  /**
   * By key, the answer for the steel it asks now: its own, or one made before for the same steel, which
   * stands in while the new one comes (`coming`). A card's key never takes another steel's numbers; the
   * design's own steel keeps its last answer while a change of it is made, so its views stay in place
   * and the bar says its figures are coming. A key still `coming` is shown, never decided on: a yes, a
   * pick or a question reads its figures only once it is not.
   */
  readonly answers: ReadonlyMap<SteelKey, SteelGot>;
  /**
   * What the 3D draws, by key: `answers`, and under a card's key the steel drawn before it until its new
   * one is made, so the picture never blinks while the numbers wait.
   */
  readonly drawn: ReadonlyMap<SteelKey, SteelGot>;
  /** The rows in sight of the steel asked first, made before the rest, for the 3D alone (`SteelNear`). */
  readonly near: SteelNear<SteelKey> | null;
  /** The keys asked now whose own answer is not in yet: a figure of theirs is still worked out. */
  readonly coming: ReadonlySet<SteelKey>;
  /** The answers are of the steels asked now; else still of the ones before. */
  readonly fresh: boolean;
  /** Something is asked. */
  readonly asking: boolean;
  /**
   * Each offer's figures on the card, and the design's own steel's — while `steel` is `coming`, its
   * last answer's, shown with the working mark.
   */
  readonly tiles: ReadonlyMap<SteelKey, SteelFigures | null>;
  readonly own: SteelFigures | null;
  /**
   * By a card's key whose steel changed and is made again, the figures its tile showed before: the
   * tile keeps saying them, with its working mark, so it never goes blank. Never current — no yes, note
   * or question reads them.
   */
  readonly before: ReadonlyMap<SteelKey, SteelFigures>;
}

/** The design has steel chosen: a steel with no row yet only keeps what was said before the yes. */
export const steelChosen = (document: StudioDocument | null): boolean =>
  (document?.steel?.rows.length ?? 0) > 0;

/** What the maker in the worker is asked for a steel of the design: one shape for every asker. */
export const steelAskOf = (
  document: StudioDocument,
  steel: StudioSteel,
  facts: RoofFacts,
  latitude: number,
  formats: FormatPack,
): SteelAsk => ({ document, facts, latitude, steel, walkUnderFreeM: null, pack: formats.steel });

/** What each key reads, by what is asked now. */
interface Answered {
  readonly answers: ReadonlyMap<SteelKey, SteelGot>;
  readonly drawn: ReadonlyMap<SteelKey, SteelGot>;
  readonly coming: ReadonlySet<SteelKey>;
  /** A coming key with no answer to stand in: what it showed before (`StepSteels.before`). */
  readonly showed: ReadonlyMap<SteelKey, SteelGot>;
}

/**
 * While a key's own answer is made: the same steel's from before stands as its own, and the design's own
 * steel keeps its last; else what its tile showed — its own earlier answer, never another tile's. A key
 * that shared another's ask in the list before too has none of its own kept: it showed that key's.
 */
function standingOf(
  key: SteelKey,
  before: SteelStandIn | undefined,
  named: ReadonlyMap<SteelKey, SteelAnswer>,
): { readonly got: SteelGot; readonly current: boolean } | null {
  if (before !== undefined && (before.same === 'steel' || key === STANDING)) {
    return { got: before.got, current: true };
  }
  const was = named.get(key) ?? before?.got;
  return was === undefined ? null : { got: was, current: false };
}

/**
 * Each key's answer: its own, the same ask's from before, or — while its own is made — the same steel's
 * from before. `under` names, for every key, the key its steel is asked under: a steel two keys share
 * is one ask, so both read its one answer.
 */
function answeredOf(
  under: ReadonlyMap<SteelKey, SteelKey>,
  reads: Omit<SteelReads<SteelKey>, 'near'>,
): Answered {
  const answers = new Map<SteelKey, SteelGot>();
  const drawn = new Map<SteelKey, SteelGot>();
  const coming = new Set<SteelKey>();
  const showed = new Map<SteelKey, SteelGot>();
  for (const [key, asked] of under) {
    const own = reads.fresh ? reads.answers.get(asked) : undefined;
    const before = reads.older.get(asked);
    const now = own ?? (before?.same === 'ask' ? before.got : undefined);
    if (now !== undefined) {
      answers.set(key, now);
      drawn.set(key, now);
      continue;
    }
    coming.add(key);
    if (before !== undefined) drawn.set(key, before.got);
    const standing = standingOf(key, before, reads.named);
    if (standing?.current === true) answers.set(key, standing.got);
    else if (standing !== null) showed.set(key, standing.got);
  }
  return { answers, drawn, coming, showed };
}

const NO_UNDER: ReadonlyMap<SteelKey, SteelKey> = new Map();

/**
 * What the step asks the maker, and the key each key's steel is asked under: the card's steels in their
 * order, a steel two keys share asked once under its first key; the design's own after them, unless the
 * card asks it already with the design as it stands (*As now*). A card's steel is asked with the design
 * as the yes would write it (`card`), so its figures are the ones the yes writes. Nothing is asked with no
 * steel chosen and the card put aside (×), so nothing is drawn, sized or listed before a choice (`M23`).
 */
function asksOf(
  offers: ReadonlyMap<SteelKey, StudioSteel> | null,
  steel: StudioSteel | null,
  askOf: (of: StudioSteel, card: boolean) => SteelAsk,
): {
  readonly reads: SteelRead<SteelKey>[] | null;
  readonly under: ReadonlyMap<SteelKey, SteelKey>;
} {
  const reads: SteelRead<SteelKey>[] = [];
  const under = new Map<SteelKey, SteelKey>();
  const first = new Map<StudioSteel, SteelRead<SteelKey>>();
  for (const [key, offered] of offers ?? []) {
    const was = first.get(offered);
    under.set(key, was?.key ?? key);
    if (was !== undefined) continue;
    const read = { key, ask: askOf(offered, true) };
    first.set(offered, read);
    reads.push(read);
  }
  if (steel !== null) {
    const ask = askOf(steel, false);
    const own = first.get(steel);
    const shared = own !== undefined && own.ask.document === ask.document;
    under.set(STANDING, shared ? own.key : STANDING);
    if (!shared) reads.push({ key: STANDING, ask });
  }
  return { reads: reads.length === 0 ? null : reads, under };
}

/**
 * The designs a card's steel was asked with, one for each way its rows are held, by the design they were
 * held from: a steel made again (each pick makes the tiles anew) is asked with the same design object, so
 * the same ask is known as the same and never made twice.
 */
const heldKept = new WeakMap<StudioDocument, Map<string, StudioDocument>>();

/** The design as the yes would write a steel of the card (`steelRowsHeld`), kept once (`heldKept`). */
function heldOnce(document: StudioDocument, held: StudioDocument): StudioDocument {
  if (held === document) return document;
  const rows = held.panels?.rows ?? [];
  const key = rows.map((row) => `${row.id}:${row.hold}:${row.low.metres}`).join('|');
  const kept = heldKept.get(document) ?? new Map<string, StudioDocument>();
  heldKept.set(document, kept);
  const was = kept.get(key);
  if (was !== undefined) return was;
  kept.set(key, held);
  return held;
}

/** Each offer's figures, the design's own steel's, and what a coming key's tile showed before. */
function figuresOf(
  of: {
    readonly document: StudioDocument | null;
    readonly steel: StudioSteel | null;
    readonly offers: ReadonlyMap<SteelKey, StudioSteel> | null;
    readonly tied: SteelTiedWhy | null;
    readonly facts: RoofFacts;
  },
  { answers, showed }: Pick<Answered, 'answers' | 'showed'>,
): Pick<StepSteels, 'tiles' | 'own' | 'before'> {
  const { document, steel, offers, tied, facts } = of;
  const tiles = new Map<SteelKey, SteelFigures | null>();
  const before = new Map<SteelKey, SteelFigures>();
  if (document === null) return { tiles, own: null, before };
  const offered = (key: SteelKey, got: SteelGot) => {
    const one = offers?.get(key);
    if (one === undefined) return null;
    return steelFiguresOf(got, document, one, { tied, facts, stands: one === steel });
  };
  let own: SteelFigures | null = null;
  for (const [key, got] of answers) {
    if (key !== STANDING) tiles.set(key, offered(key, got));
    else if (steel !== null)
      own = steelFiguresOf(got, document, steel, { tied, facts, stands: true });
  }
  for (const [key, got] of showed) {
    const shown = offered(key, got);
    if (shown !== null) before.set(key, shown);
  }
  return { tiles, own, before };
}

/**
 * The steels of the Structure step, made in the worker: with the card shown, each steel
 * it offers in the order given — the picks together first — one ask for a steel two keys share; with
 * steel chosen, the design's own after them unless the card asks it already (*As now*); an earlier
 * answer stands in while a key's own is made. One list, so no ask of the step passes another by.
 */
export function useSteelMade(input: {
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly formats: FormatPack;
  readonly latitude: number;
  readonly here: boolean;
  /** The card's steels, the first first; `null` while the card is not shown. */
  readonly offers: ReadonlyMap<SteelKey, StudioSteel> | null;
  /** The card's lines: a card's steel holds their rows as the yes would (`steelRowsHeld`). */
  readonly lines: readonly CardLine[];
  readonly tied: SteelTiedWhy | null;
  readonly tries: number;
}): StepSteels {
  const { document, here, offers, facts, latitude, tied, formats, lines } = input;
  const steel = steelChosen(document) ? (document?.steel ?? null) : null;
  const asked = useMemo(() => {
    if (!here || document === null) return { reads: null, under: NO_UNDER };
    const askOf = (of: StudioSteel, card: boolean) => {
      const held = card ? steelRowsHeld(document, of, formats.panels, lines) : document;
      return steelAskOf(heldOnce(document, held), of, facts, latitude, formats);
    };
    return asksOf(offers, steel, askOf);
  }, [here, document, offers, steel, facts, latitude, formats, lines]);
  const { near, ...reads } = useSteelReads(asked.reads, input.tries, true);
  const { answers: made, fresh, older, named } = reads;
  const { answers, drawn, coming, showed } = useMemo(
    () => answeredOf(asked.under, { answers: made, fresh, older, named }),
    [asked.under, made, fresh, older, named],
  );
  const figures = useMemo(
    () => figuresOf({ document, steel, offers, tied, facts }, { answers, showed }),
    [answers, showed, document, steel, offers, tied, facts],
  );
  return {
    ...{ offers, answers, drawn, near, coming, fresh },
    asking: asked.reads !== null,
    ...figures,
  };
}
