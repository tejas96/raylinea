import type {
  ProvenanceStanding as ContractStanding,
  ProvenanceTier,
  TranslatedText,
} from '@raylinea/contracts';
import type {
  EnergySource,
  Freshness,
  FreshnessWarning,
  ProjectionAssumption,
  ProjectionAssumptions,
} from '@raylinea/domain';

/**
 * A mark colour, named as a DS colour token rather than as a CSS colour string — the web half
 * resolves it to `var(--<token>)`, the native half to `colors[<token>]`. One vocabulary,
 * both platforms, and no raw colour can enter through a caller's tier.
 */
export type ProvenanceMarkToken =
  | 'success'
  | 'success-text'
  | 'info'
  | 'info-text'
  | 'warning'
  | 'warning-text'
  | 'danger'
  | 'danger-text'
  | 'neutral'
  | 'neutral-text'
  | 'accent'
  | 'text-tertiary'
  | 'text-secondary'
  | 'mark-subtle';

/**
 * A tier: one of `contracts`' four, or `"unmarked"` — which renders nothing and *records
 * that the absence is deliberate*, as distinct from having forgotten.
 *
 * **CLOSED** (no screen invents a fifth tier). A caller's own word — the catalog's
 * *verified datasheet*, a usage screen's *actual usage* — is prose beside the tier, so it
 * goes in `source`.
 */
export type ProvenanceTierSpec = ProvenanceTier | 'unmarked';

/**
 * The second axis: how far a figure can be relied on as **final**. Orthogonal to the tier — a
 * derived figure from a stale version is still derived, and still must not read as final.
 *
 * - `confirmed` — the account confirmed it.
 * - `provisional` — a value is shown and is being superseded.
 * - `reported` — a person says it happened; the system has not confirmed it.
 * - `pending` — no value exists yet.
 *
 * Omit it and nothing renders. Set it — including `"confirmed"` — and the word renders, which is
 * how a ledger shows confirmed and reported money as visibly different things on one screen.
 *
 * The four names are `contracts`', derived from domain's `PROVENANCE_STANDINGS` — the same list
 * the format layer binds to a figure, so a standing drawn here and a standing carried
 * with an amount cannot drift apart.
 */
export type ProvenanceStanding = ContractStanding;

/**
 * The words a label prints, in the reader's language. The consumer builds them from
 * `@raylinea/i18n`'s `tierLabel`, `standingLabel`, `energySourceLabel` and `freshnessLabel`, and
 * mounts them once with `ProvenanceWordsProvider`; this package holds no word of its own.
 */
export interface ProvenanceWords {
  tier: (tier: ProvenanceTier) => TranslatedText;
  standing: (standing: ProvenanceStanding) => TranslatedText;
  energySource: (source: EnergySource) => TranslatedText;
  /** Never handed `current`, which prints nothing. */
  freshness: (warning: FreshnessWarning) => TranslatedText;
  /** The word that calls a figure a projection — never left to the reader to infer. */
  projection: TranslatedText;
  /** One stated assumption beside it, its value already printed — "over 25 years". */
  assumption: (kind: ProjectionAssumption, value: string) => TranslatedText;
}

export type ProvenanceAlign = 'left' | 'right' | 'center';

/**
 * How much the line must carry. `quiet` (default) — the line sits among other facts beside a
 * figure, in the quiet role. `load-bearing` — the tier IS the surface's honesty contract, as on a
 * declared size nothing else qualifies, so the words take the secondary role. A
 * token the component picks, never a colour a screen hands in.
 */
export type ProvenanceEmphasis = 'quiet' | 'load-bearing';

export interface ProvenanceProps {
  tier?: ProvenanceTierSpec;
  standing?: ProvenanceStanding;
  /**
   * Whether the figure is still current, as `QualifiedAmount` carries it — `null` for a
   * record. Every state but `current` prints its word, and a stale one names what moved.
   */
  freshness?: Freshness | null;
  /**
   * The energy data the figure was computed from, as `QualifiedAmount` carries it —
   * printed `"Real · PVGIS (SARAH3)"` or `"Built-in estimate ±10%"` in the reader's language.
   */
  energySource?: EnergySource | null;
  /**
   * Any word a caller needs beside the tier — the catalog's *verified datasheet*, or a
   * fact such as a usage meter's billing period — so it stays a string.
   */
  source?: string;
  /**
   * The assumptions a multi-year figure rides on, as `QualifiedAmount` carries
   * them: the label prints the word that calls the figure a projection and then each assumption
   * `statedAssumptions` lists, in that order and never its own — beside the tier, never on hover.
   */
  projection?: ProjectionAssumptions | null;
  note?: TranslatedText;
  /** 12 (default) or 13. Never below 12 — the type floor. */
  size?: number;
  align?: ProvenanceAlign;
  inline?: boolean;
  emphasis?: ProvenanceEmphasis;
}

/** The tier alone — always its visible word, never a dot alone. */
export interface ProvenanceTierProps {
  tier?: ProvenanceTierSpec;
  /** 12 (default) or 13. Never below 12 — the type floor. */
  size?: number;
  emphasis?: ProvenanceEmphasis;
}
