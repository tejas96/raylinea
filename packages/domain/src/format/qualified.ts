import type { MinorUnits } from '../money/minor-units';
import type { EnergySource } from './energy-source';
import type { Freshness } from './freshness';
import { formatCompactMoney, formatMinorUnits, formatMoney, type MoneyOptions } from './money';
import type { Numberish } from './number';
import type { FormatPack } from './pack';
import type { ProjectionAssumptions } from './projection';

/**
 * The honesty half of the format layer — a figure and the obligations it carries,
 * obtained together or not at all.
 *
 * **Why this is a value and not a prop.** A tier passed beside an amount is a tier a narrow
 * screen can leave out, and the rule names that exact temptation: compact notation and small
 * screens are where a qualifier gets dropped "for space". Here the amount cannot be produced
 * without its tier, and compacting rewrites only the figure — so the layout gives way and the
 * content does not.
 *
 * The three laws it joins, each owned elsewhere and consumed here: every user-visible quantity
 * carries exactly one tier, a figure that is not reconciled reads provisional rather
 * than final, and one computed figure renders identically wherever it appears with the
 * same tier and the same disclosure.
 */

/**
 * The four tiers, product-wide. A readonly tuple, so `packages/contracts` derives its
 * `z.enum` from this one list rather than restating it — the shape `MEASUREMENT_SYSTEMS` takes.
 *
 * **The order is policy**: strongest first, weakest last, and `weakestTier` reads it.
 * Reordering it changes the tier of every aggregate the product computes.
 *
 * `packages/domain` cannot import `packages/contracts`, so the format layer that carries a tier
 * has to own the tier's words; the design system's OPEN tier vocabulary (a caller's own phrase,
 * `"Verified datasheet"`) is a separate thing and stays where it is drawn.
 */
export const PROVENANCE_TIERS = ['measured', 'derived', 'estimated', 'assumed'] as const;
export type ProvenanceTier = (typeof PROVENANCE_TIERS)[number];

/**
 * The tier of a figure a person typed or a company stated, with nothing measured or designed behind
 * it: a typed price, a typed system size, the company's own track record — and so is all
 * it is summed into. A surface that carries such a figure on to someone else states it.
 */
export const STATED_FIGURE_TIER: ProvenanceTier = 'assumed';

/**
 * The second axis: how far a figure can be relied on as FINAL. Orthogonal to the tier —
 * a derived figure computed from a stale version is still derived, and still must not read final.
 */
export const PROVENANCE_STANDINGS = ['confirmed', 'provisional', 'reported', 'pending'] as const;
export type ProvenanceStanding = (typeof PROVENANCE_STANDINGS)[number];

/**
 * The tier an aggregate carries: the weakest among its members. `null` when there are no
 * members or any member's tier is not established — a number whose tier cannot be established is
 * not rendered as a number, and taking the weakest of the REST would launder the unknown.
 */
export function weakestTier(members: readonly (ProvenanceTier | null)[]): ProvenanceTier | null {
  let weakest: ProvenanceTier | null = null;
  for (const tier of members) {
    if (tier === null) return null;
    if (weakest === null || PROVENANCE_TIERS.indexOf(tier) > PROVENANCE_TIERS.indexOf(weakest)) {
      weakest = tier;
    }
  }
  return weakest;
}

/** What a caller must state about a figure before the layer will render it. */
export type Qualifier = FigureQualifier | ProjectionQualifier;

/** A figure that is not a projection: any standing its caller can claim. */
interface FigureQualifier extends QualifierBase {
  /** Omitted where nothing was claimed; never invented to fill the field. */
  readonly standing?: ProvenanceStanding;
  /** Said out loud: `null` is not a projection, and leaving it out does not compile. */
  readonly projection: null;
}

/**
 * A projection — savings, payback, lifetime value, an EMI — with the assumptions it
 * rests on. Never `confirmed`: that is the standing of a reconciled figure, money owed, and a
 * projection is never owed, earned or promised. Refused here rather than rewritten, so the
 * caller's claim is corrected where it is made.
 */
interface ProjectionQualifier extends QualifierBase {
  readonly standing?: Exclude<ProvenanceStanding, 'confirmed'>;
  readonly projection: ProjectionAssumptions;
}

interface QualifierBase {
  /** Exactly one, always — the rule has no default and no absent case for a quantity. */
  readonly tier: ProvenanceTier;
  /** The words that must travel with the figure — `"Excludes subsidy"`. */
  readonly disclosure?: string;
  /**
   * The energy data the figure was computed from, `null` where no irradiance fed it.
   * Required, not optional: a payback call site that left it out would print a figure computed
   * from the fallback as final — the omission the rule exists to stop.
   */
  readonly energySource: EnergySource | null;
  /**
   * Whether the figure is still current, from `freshnessOf`; `null` for a RECORD — a
   * payment received, an amount a person typed, a shared version's figures — which was never
   * computed, so nothing was pinned and nothing can go stale. Required, not optional: a proposal
   * total that left it out would print a stale price as final — the omission the rule forbids.
   */
  readonly freshness: Freshness | null;
}

/**
 * A rendered figure and everything that must render with it. The one shape a surface, a document,
 * an export and the voice agent all read, so two renderings of one figure cannot disagree.
 */
export interface QualifiedAmount {
  /**
   * The computed figure itself, in MAJOR units — the one source every rendering re-reads.
   * It travels with the value so that compacting re-renders this figure rather than
   * whichever number a second call site happened to hold.
   */
  readonly value: Numberish;
  /** The figure as the reader sees it. Empty for a value that is not a number — never `NaN`. */
  readonly text: string;
  readonly tier: ProvenanceTier;
  readonly standing: ProvenanceStanding | null;
  readonly disclosure: string | null;
  readonly energySource: EnergySource | null;
  readonly freshness: Freshness | null;
  /** The assumptions a projection rests on; `null` for a figure that is not one. */
  readonly projection: ProjectionAssumptions | null;
}

/**
 * Money that cannot be relied on as final never reads final: money computed from the energy
 * fallback, and money whose comparison did not say current — stale, recomputing, or never
 * compared. A standing that would read final — none, or `confirmed` — becomes
 * `provisional`; `pending` and `reported` already read not final. The tier is left alone: neither
 * changes how the figure was produced.
 */
function moneyStanding(qualifier: Qualifier): ProvenanceStanding | null {
  const standing = qualifier.standing ?? null;
  const readsFinal = standing === null || standing === 'confirmed';
  const fromFallback = qualifier.energySource?.kind === 'estimate';
  /* `?? null` for untyped callers, which the type cannot reach. */
  const freshness = qualifier.freshness ?? null;
  const notCurrent = freshness !== null && freshness.kind !== 'current';
  return (fromFallback || notCurrent) && readsFinal ? 'provisional' : standing;
}

function qualifiedMoney(value: Numberish, text: string, qualifier: Qualifier): QualifiedAmount {
  return {
    value,
    text,
    tier: qualifier.tier,
    standing: moneyStanding(qualifier),
    disclosure: qualifier.disclosure ?? null,
    /* `??` for untyped callers, which the type cannot reach. */
    energySource: qualifier.energySource ?? null,
    freshness: qualifier.freshness ?? null,
    projection: qualifier.projection ?? null,
  };
}

/** A major-unit amount with its obligations — the ordinary screen figure. */
export function qualifyMoney(
  pack: FormatPack,
  amount: Numberish,
  qualifier: Qualifier,
  options?: MoneyOptions,
): QualifiedAmount {
  return qualifiedMoney(amount, formatMoney(pack, amount, options), qualifier);
}

/**
 * A minor-unit amount with its obligations, printed TO the minor unit — the figure that has to
 * reconcile. Never rounded to the screen default on the way out.
 */
export function qualifyMinorUnits(
  pack: FormatPack,
  amount: MinorUnits,
  qualifier: Qualifier,
): QualifiedAmount {
  /* The held value is the MAJOR-unit figure the text shows, so compacting it later reads the
     same number a reader read rather than a paise count a thousand times larger. */
  const major = amount / 10 ** pack.minorUnitDigits;
  return qualifiedMoney(major, formatMinorUnits(pack, amount), qualifier);
}

/**
 * The compact figure, carrying the SAME obligations the full rendering carried.
 *
 * It takes a qualified amount rather than a raw number on purpose: compacting is the one place
 * the rule says a qualifier gets lost, so the only way to reach the compact form is through a
 * value that already has one.
 */
export function compactQualified(pack: FormatPack, amount: QualifiedAmount): QualifiedAmount {
  return { ...amount, text: formatCompactMoney(pack, amount.value) };
}

/**
 * Every obligation on a figure, as the words a reader must be shown. A surface renders this list
 * whole or renders no figure — there is no subset that is still honest.
 *
 * The energy source is NOT in it: its label names a database, so it is no single identity word.
 * A surface prints `energySource` through `@raylinea/i18n`'s `energySourceLabel` beside this
 * list, or it drops an obligation. Nor is `freshness`: a stale figure already reads `provisional`
 * here, and what moved is printed beside it by the provenance label. Nor is
 * `projection`: the word that calls a figure a projection, and each assumption with its value, are
 * printed beside this list by the same label, or the projection reads as money owed.
 */
export function qualifiers(amount: QualifiedAmount): string[] {
  const words: string[] = [amount.tier];
  if (amount.standing !== null) words.push(amount.standing);
  if (amount.disclosure !== null) words.push(amount.disclosure);
  return words;
}
