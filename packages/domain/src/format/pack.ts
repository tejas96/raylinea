import { IN_MARKET, type MarketCode } from '../market/code';
import type { AdministrativeArea } from './areas';
import { IN_AREAS } from './areas-in';
import { type ChecklistRow, IN_DOCUMENT_CHECKLIST } from './checklist';
import { type DrawingMarketFacts, IN_DRAWING_FACTS } from './drawing-facts';
import { ENERGY_FACTS_DEFAULT, type EnergyMarketFacts } from './energy-facts';
import type { CalendarDate } from './holidays';
import { IN_INSTALL_STEPS, type InstallStepRow } from './install-steps';
import type { PackLabel } from './languages';
import { IN_PANEL_FACTS, type PanelMarketFacts } from './panel-facts';
import { IN_PROPOSAL_FACTS, type ProposalMarketFacts } from './proposal-facts';
import { IN_ROOF_FACTS, type RoofMarketFacts } from './roof-facts';
import type { SteelMarketFacts } from './steel-facts';
import { IN_STEEL_FACTS } from './steel-facts-values';
import { IN_UTILITIES, type UtilityDirectory } from './utility';
import { type DisplayVocabulary, IN_VOCABULARY } from './vocabulary';
import type { WiringMarketFacts } from './wiring-facts';
import { IN_WIRING_FACTS } from './wiring-facts-values';

/**
 * `pack.formats` — the market's format values. F1 owns these VALUES; F3 owns the
 * single rendering implementation that consumes them, and it sits beside this file.
 *
 * The split is the point: a module that needs a market fact names this key and reads it here,
 * so "no market fact is ever a module-level constant" holds mechanically.
 *
 * **The shape is FLAT because `packages/ui`'s `MarketProvider` takes it flat:** `id`, `locale`,
 * `currency`, `currencyFractionDigits`, `clock` and `taxIdLabel` are its prop names. Grouping them
 * into sub-objects here would mean the provider and this package each declaring their own pack —
 * the second copy this slice exists to remove. The added fields (the minor unit, the timezone, the phone spec)
 * sit beside them.
 *
 * A pack is DATA. Nothing here reads a clock, an environment or a request — the tenant's own
 * values (its timezone above all) are substituted by the caller that resolves the pack.
 */

/**
 * One rung of the compact ladder. `suffix` is a UNIT, so the rule binds it: technical units are
 * never translated and never separated from their value. `92L` reads `92L` in Marathi.
 */
export interface CompactStep {
  /** Magnitude at which this rung takes over. Rungs are read largest-first. */
  readonly from: number;
  readonly divisor: number;
  readonly suffix: string;
}

export interface PhoneFormats {
  /** The market's calling code. Storage and transport stay E.164; this is display. */
  readonly dialCode: string;
  /** Digit grouping of the national number — India reads `98450 27746`. */
  readonly nsnGroups: readonly number[];
  /** National-number length, the shape a caller validates against before it dials or sends. */
  readonly nsnLength: number;
}

/**
 * The two systems a reader may see lengths in. A readonly tuple, so contracts derives
 * its `z.enum` and the migration mirrors the pgEnum for a person's preference from this one list.
 */
export const MEASUREMENT_SYSTEMS = ['metric', 'imperial'] as const;
export type MeasurementSystem = (typeof MEASUREMENT_SYSTEMS)[number];

export interface FormatPack {
  /** The market's code (`market/code.ts`), never a label. */
  readonly id: MarketCode;
  /** The market's name in each language — what a default names it by (*Default for India*). */
  readonly name: PackLabel;
  /**
   * The market's GROUPING and date ORDER locale — never the reader's; a date's names are
   * the reader's (`datetime.ts`). `withLatinDigits` is not decoration: it pins Latin digits
   * at the Intl call itself, so a pack authored with a Devanagari-defaulting tag
   * still renders `4,52,471`.
   */
  readonly locale: string;
  /** ISO 4217. One currency per tenant, server-assigned from its market. */
  readonly currency: string;
  /** The symbol the market writes. `null` asks Intl for the locale's — "INR" is the last resort. */
  readonly currencySymbol: string | null;
  readonly symbolPosition: 'before' | 'after';
  /**
   * What an ordinary screen shows. India reads whole rupees on a dashboard and paise on an
   * invoice, so a document asks for `minorUnitDigits` explicitly rather than inheriting this.
   */
  readonly currencyFractionDigits: number;
  /**
   * The currency's minor unit (paise, two decimals). This is the RECONCILIATION unit —
   * the one BOM ↔ proposal ↔ tranches ↔ payments must agree to. Never lower it to fit a screen.
   */
  readonly minorUnitDigits: number;
  /** Largest rung first. An empty ladder means the market does not compact. */
  readonly compactSteps: readonly CompactStep[];
  readonly clock: '24h' | '12h';
  /**
   * IANA zone. The pack supplies the market's DEFAULT; a tenant's own zone replaces
   * it before any user-facing date renders, and the rule forbids rendering in any other.
   */
  readonly timeZone: string;
  /** ISO-numbered: 1 = Monday … 7 = Sunday. Declared, never probed — India's week starts Sunday. */
  readonly firstDayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /**
   * What a customer document calls the tax number — `GSTIN` in IN. A statutory identifier's
   * name, so it belongs to the never-translated set alongside operator names.
   */
  readonly taxIdLabel: string;
  /**
   * What a customer document calls the bank's routing code — `IFSC` in IN. A statutory
   * identifier's name, never translated, as `taxIdLabel` is.
   */
  readonly bankRoutingLabel: string;
  readonly phone: PhoneFormats;
  /** The market's default. A per-user preference may override it — never for procurement. */
  readonly measurementSystem: MeasurementSystem;
  /**
   * The market's own holiday days. A tenant ADDS to this and never
   * subtracts; `holidays.ts` is the one place the two are combined.
   */
  readonly holidayCalendar: readonly CalendarDate[];
  /**
   * The calling codes an OTP may be SENT to, per this market's rollout.
   * A switch, never a code change: enabling a country is a pack revision.
   */
  readonly otpDestinationDialCodes: readonly string[];
  /** What a user reads for a canonical machine value. */
  readonly vocabulary: DisplayVocabulary;
  /** The project document rows; the projects module seeds and states them. */
  readonly documentChecklist: readonly ChecklistRow[];
  /** The standard installation steps; the projects module seeds and ticks them (`install-steps.ts`). */
  readonly installSteps: readonly InstallStepRow[];
  /** Regions, their network operators, and how long the operator's queue runs. */
  readonly utilities: UtilityDirectory;
  /**
   * The administrative areas a site sits in, each with a point an energy
   * estimate is asked for. Empty on a pack stored before proposals: step 3 then offers none.
   */
  readonly areas: readonly AdministrativeArea[];
  /**
   * What a proposal built without a design reads of the market.
   * `null` on a pack stored before proposals: its size checks say they were skipped, and nothing
   * is forecast.
   */
  readonly proposal: ProposalMarketFacts | null;
  /**
   * The height a roof stands at, in metres, until a person or the height map sets
   * its own: the market's usual storey, `assumed`.
   */
  readonly storeyHeightM: number;
  /**
   * The size a typed roof starts at, in metres, before a person slides it: the
   * market's usual house roof, `assumed`.
   */
  readonly typedRoofLengthM: number;
  readonly typedRoofWidthM: number;
  /** What the market's roofs usually measure, and its roof types' order. */
  readonly roof: RoofMarketFacts;
  /** How the market's panels stand, and what its power company and rules ask. */
  readonly panels: PanelMarketFacts;
  /** The steel the market's frames start from: sizes, feet, bolts and their rules. */
  readonly steel: SteelMarketFacts;
  /** What the market asks of the wiring: volts, cables, fuses, earth and the supply. */
  readonly wiring: WiringMarketFacts;
  /** What a design's year starts from where nothing drawn says more: dust, downtime, cables. */
  readonly energy: EnergyMarketFacts;
  /** What the market writes on a design's drawings. */
  readonly drawings: DrawingMarketFacts;
}

/**
 * A locale tag that prints 0–9 whatever its language's own digits. Marathi's
 * default is Devanagari, so every `Intl` locale a reader can see — a pack's, the translator's —
 * is built through here.
 */
export function withLatinDigits(tag: string): string {
  return `${tag}-u-nu-latn`;
}

/**
 * India — the one authored pack at launch. Every value below is a fixed ruling.
 */
export const IN_FORMATS: FormatPack = {
  id: IN_MARKET,
  name: { en: 'India', hi: 'भारत', mr: 'भारत' },
  /** `en-IN` groups `4,52,471`; the `latn` pin keeps Latin digits whatever tag a pack is authored with. */
  locale: withLatinDigits('en-IN'),
  currency: 'INR',
  currencySymbol: '₹',
  symbolPosition: 'before',
  currencyFractionDigits: 0,
  /** Paise. */
  minorUnitDigits: 2,
  /** `₹92L`, `₹1.4 Cr`. The source names no thousands rung, so the ladder starts at lakh. */
  compactSteps: [
    { from: 1e7, divisor: 1e7, suffix: ' Cr' },
    { from: 1e5, divisor: 1e5, suffix: 'L' },
  ],
  clock: '24h',
  /** A DEFAULT; the tenant's own zone replaces it. */
  timeZone: 'Asia/Kolkata',
  /** CLDR territory IN. Declared rather than probed, so the shipped answer is readable. */
  firstDayOfWeek: 7,
  taxIdLabel: 'GSTIN',
  bankRoutingLabel: 'IFSC',
  /** `+91`, E.164 identity, 10-digit national number read in two groups of five. */
  phone: { dialCode: '+91', nsnGroups: [5, 5], nsnLength: 10 },
  /** Metric. */
  measurementSystem: 'metric',
  /**
   * India declares NONE. TCCCPR states no holiday rule and names no
   * date, so every IN holiday is the tenant's own working calendar. An authored
   * empty value, never a missing one.
   */
  holidayCalendar: [],
  /** `+91` by default; another country code is a pack revision, not a release. */
  otpDestinationDialCodes: ['+91'],
  vocabulary: IN_VOCABULARY,
  documentChecklist: IN_DOCUMENT_CHECKLIST,
  installSteps: IN_INSTALL_STEPS,
  utilities: IN_UTILITIES,
  areas: IN_AREAS,
  proposal: IN_PROPOSAL_FACTS,
  storeyHeightM: 3,
  typedRoofLengthM: 10,
  typedRoofWidthM: 8,
  roof: IN_ROOF_FACTS,
  panels: IN_PANEL_FACTS,
  steel: IN_STEEL_FACTS,
  wiring: IN_WIRING_FACTS,
  energy: ENERGY_FACTS_DEFAULT,
  drawings: IN_DRAWING_FACTS,
};
