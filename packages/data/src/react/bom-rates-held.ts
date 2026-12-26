import {
  BOUGHT_FIELDS,
  type BoughtTerms,
  type BoughtThing,
  boughtKeyOf,
  NOTHING_SAID,
  NOTHING_STANDS,
  type StandingTerms,
  sameTerm,
} from '@raylinea/domain';
import type { BomRateTrouble, BookWords } from './bom-money-view';
import { type SideSaving, worstSaving } from './studio-save-queue';

/** What the BOM holds of its rates on this device: what is known, what is on its way, and what waits for a card to close. */

export type Terms = Partial<BoughtTerms>;

/** A change of one thing, on its way or not saved. */
export interface RateSent {
  readonly thing: BoughtThing;
  readonly set: Terms;
  readonly keep: boolean;
  /** `null`: nothing of it goes into the price book. */
  readonly book: BookWords | null;
  /** What stood as the oldest of it was typed; `null`: that is read before anything is written over it. */
  readonly seen: StandingTerms | null;
  /**
   * What its line was bought as under its name of before: what was said of that is read first, and goes along.
   * `whole`: with what nobody said, over a name the line had already.
   */
  readonly from: { readonly thing: BoughtThing; readonly whole: boolean } | null;
  readonly trouble: BomRateTrouble | null;
}

/** *Save for all designs*: what is typed of the thing is the company's too, once its card closes. */
export interface RateTick {
  readonly thing: BoughtThing;
  readonly on: boolean;
  readonly book: BookWords;
}

/** Each by `boughtKeyOf`. */
export interface RatesHeld {
  readonly known: ReadonlyMap<string, StandingTerms>;
  readonly sent: ReadonlyMap<string, RateSent>;
  /** What the person said of the ticks of the open card. */
  readonly ticks: ReadonlyMap<string, RateTick>;
  /** Goes up with each change that is saved, or that was made elsewhere: a sum of before is old. */
  readonly round: number;
}

export const without = (set: Terms, field: keyof BoughtTerms): Terms =>
  Object.fromEntries(Object.entries(set).filter(([each]) => each !== field));

const termsOf = (of: (field: keyof BoughtTerms) => string | null): Terms =>
  Object.fromEntries(
    BOUGHT_FIELDS.flatMap((field) => {
      const value = of(field);
      return value === null ? [] : [[field, value]];
    }),
  );

/**
 * All that counts of a thing by a person's word: this design's with what is typed over it, else the company's.
 * `whole`: with what nobody said, as `null`.
 */
export const allSaid = ({ design, saved }: StandingTerms, typed: Terms, whole: boolean): Terms => {
  const own: BoughtTerms = { ...design, ...typed };
  const said = termsOf((field) => own[field] ?? saved[field]);
  return whole ? { ...NOTHING_SAID, ...said } : said;
};

/** Why a change is not saved stands under the rate, in place of what the company has. */
export const underRate = (trouble: BomRateTrouble | null): boolean =>
  trouble !== null && (trouble.kind !== 'changed' || trouble.field === 'rate');

/**
 * What a person has seen of the company's own for a thing, on its card or in the form: the rate, unless a
 * trouble stands in its place, for it is beside the field; the tax and the supplier only while they count. One
 * that was seen stays so once another is typed over it.
 */
export const savedInSight = (
  { design, saved }: StandingTerms,
  { typed, trouble }: { readonly typed: Terms; readonly trouble: BomRateTrouble | null },
  before: BoughtTerms,
): BoughtTerms => {
  const of = (field: keyof BoughtTerms) =>
    design[field] === null && typed[field] === undefined ? saved[field] : before[field];
  return {
    rate: (underRate(trouble) ? before : saved).rate,
    taxPct: of('taxPct'),
    supplier: of('supplier'),
  };
};

/** What is one and the same of two; all else as `null`. */
export const sameOf = (one: BoughtTerms, other: BoughtTerms): BoughtTerms => ({
  ...NOTHING_SAID,
  ...termsOf((field) => (sameTerm(field, one[field], other[field]) ? one[field] : null)),
});

/** What stands of a thing once a change of it is written. A design that goes back to the company's own takes nothing from it. */
export const afterSent = (
  was: StandingTerms,
  { set, keep }: Pick<RateSent, 'set' | 'keep'>,
): StandingTerms => ({
  design: { ...was.design, ...set },
  saved: keep ? { ...was.saved, ...termsOf((field) => set[field] ?? null) } : was.saved,
});

/** What is typed for this design and is not what the company has: what the tick would save for all of them. */
export const beyondSaved = (own: Terms, saved: BoughtTerms): Terms =>
  termsOf((field) => {
    const value = own[field] ?? null;
    return sameTerm(field, value, saved[field]) ? null : value;
  });

/** The same of one thing, with what is on its way. */
export function beyondOf({ known, sent }: RatesHeld, key: string): Terms {
  const { design, saved } = known.get(key) ?? NOTHING_STANDS;
  return beyondSaved({ ...design, ...sent.get(key)?.set }, saved);
}

/** What is known of a thing whose own rate of this design was not in sight. */
export const designHidden = ({ known }: RatesHeld, thing: BoughtThing): StandingTerms => ({
  design: NOTHING_SAID,
  saved: (known.get(boughtKeyOf(thing)) ?? NOTHING_STANDS).saved,
});

/** Something typed is saved for all designs only as its card closes. */
export const waitsForClose = (held: RatesHeld, things: ReadonlySet<string>): boolean =>
  [...held.ticks].some(
    ([key, { on }]) => on && things.has(key) && Object.keys(beyondOf(held, key)).length > 0,
  );

/** What is not one and the same of two things. */
export const differing = (one: BoughtTerms, other: BoughtTerms) =>
  BOUGHT_FIELDS.filter((field) => !sameTerm(field, one[field], other[field]));

/** Two things that become one: the other takes what the one has, and gives what only it has. */
export function evened(
  one: BoughtTerms,
  other: BoughtTerms,
): { readonly one: Terms; readonly other: Terms } {
  const apart = differing(one, other);
  const of = (from: BoughtTerms, has: boolean): Terms =>
    Object.fromEntries(
      apart.filter((field) => (one[field] !== null) === has).map((field) => [field, from[field]]),
    );
  return { one: of(other, false), other: of(one, true) };
}

/** Of a change that is not saved, whether a person can still do something about it, and what its mark is. */
const TROUBLED: Readonly<Record<BomRateTrouble['kind'], SideSaving>> = {
  offline: 'offline',
  failed: 'failed',
  changed: 'failed',
  // The server will not have it: the line says so, and nobody is held back by it.
  refused: 'saved',
  noRoom: 'saved',
};

/** Where the rates stand. One that is not saved, of a thing no line is bought as any more, holds nobody back. */
export const savingOf = ({ sent }: RatesHeld, things: ReadonlySet<string>): SideSaving =>
  worstSaving(
    [...sent].map(([key, { trouble }]) => {
      if (trouble === null) return 'saving';
      return things.has(key) ? TROUBLED[trouble.kind] : 'saved';
    }),
  );
