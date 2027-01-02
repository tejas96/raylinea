import type { MarketCode } from '../market/code';
import type { PackLabel, UiLanguage } from './languages';

/**
 * `pack.formats` — the market's format values. The single rendering implementation that consumes
 * them sits beside this file.
 *
 * The split is the point: a module that needs a market fact names this key and reads it here,
 * so "no market fact is ever a module-level constant" holds mechanically.
 *
 * **The shape is FLAT because `packages/ui`'s `useFormat` and every stored pack read it flat:** `id`,
 * `locale`, `currency`, `currencyFractionDigits`, `clock`, `taxIdLabel`. Grouping them into sub-objects
 * here would mean a second shape of the same pack.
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
  /** Digit grouping of the national number — India reads `98450 27746`. Empty where no grouping fits all. */
  readonly nsnGroups: readonly number[];
  /** What stands before each group: `(`, `) ` and `-` in `(415) 555-0132`. Empty for a space between them. */
  readonly nsnMarks: readonly string[];
  /** The usual length of a national number, the longest where there are several. */
  readonly nsnLength: number;
  readonly nsnMin: number;
  readonly nsnMax: number;
  /** RegExp source of a national number as the market gives them out, or `null` for any of the right length. */
  readonly pattern: string | null;
  /** RegExp source of the ones that take a text, or `null` where the number does not tell. */
  readonly mobile: string | null;
  /** RegExp source of the area code at the start, where groups are not fixed: what follows it stands alone. */
  readonly areaCode: string | null;
  /** What is dialled before a national number inside the country: `0`. Never stored. */
  readonly trunkPrefix: string;
  /** A number as people write it, for an empty box. */
  readonly placeholder: string;
}

/**
 * The two systems a reader may see lengths in. A readonly tuple, so contracts derives
 * its `z.enum` and the migration mirrors the pgEnum for a person's preference from this one list.
 */
export const MEASUREMENT_SYSTEMS = ['metric', 'imperial'] as const;
export type MeasurementSystem = (typeof MEASUREMENT_SYSTEMS)[number];

/**
 * How a market writes a date: the order and the marks round `{day}`, `{month}` and `{year}`. `{month}` is
 * the name; `{dd}` and `{mm}` are two digits.
 */
export interface DatePatterns {
  /** `12 Mar 2026` */
  readonly full: string;
  /** `12 Mar`: the year goes without saying. Where `full` holds this text, a range says the year once. */
  readonly dayMonth: string;
  /** `March 2026` */
  readonly monthYear: string;
  /** `12 March 2026`, with the month's whole name: for papers. */
  readonly long: string;
}

/** The order most of the world writes, and what a pack stored before it named its own is read with. */
export const DAY_FIRST: DatePatterns = {
  full: '{day} {month} {year}',
  dayMonth: '{day} {month}',
  monthYear: '{month} {year}',
  long: '{day} {month} {year}',
};

export interface FormatPack {
  /** The market's code (`market/code.ts`), never a label. */
  readonly id: MarketCode;
  /** The pack of no one country: the company chose its money, tax and dates itself (`countries/`). */
  readonly isGeneral: boolean;
  /** The market's name — what a default names it by (*Default for India*). */
  readonly name: PackLabel;
  /**
   * The market's GROUPING locale — never the reader's. `withLatinDigits` is not decoration: it
   * pins Latin digits at the Intl call itself, so a pack authored with a Devanagari-defaulting
   * tag still renders `4,52,471`.
   */
  readonly locale: string;
  /** The languages people of this market are offered first, the usual one on top. */
  readonly languages: readonly UiLanguage[];
  readonly datePatterns: DatePatterns;
  /** ISO 4217. One currency per tenant, server-assigned from its market. */
  readonly currency: string;
  /** The symbol the market writes. `null` asks Intl for the locale's — "INR" is the last resort. */
  readonly currencySymbol: string | null;
  readonly symbolPosition: 'before' | 'after';
  /**
   * What an ordinary screen shows. India reads whole rupees on a screen and paise
   * where it must reconcile, so a total asks for `minorUnitDigits` explicitly rather than inheriting this.
   */
  readonly currencyFractionDigits: number;
  /**
   * The currency's minor unit (paise, two decimals). This is the RECONCILIATION unit —
   * the one every total must agree to. Never lower it to fit a screen.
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
  /** Every zone of the country, the one with the most people first. */
  readonly timeZones: readonly string[];
  /** ISO-numbered: 1 = Monday … 7 = Sunday. Declared, never probed — India's week starts Sunday. */
  readonly firstDayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /**
   * What the market calls the tax number — `GSTIN` in IN. A statutory identifier's
   * name, never translated.
   */
  readonly taxIdLabel: string;
  readonly phone: PhoneFormats;
  /** The market's default. A per-user preference may override it. */
  readonly measurementSystem: MeasurementSystem;
}

/**
 * A locale tag that prints 0–9 whatever its language's own digits. Marathi's
 * default is Devanagari, so every `Intl` locale a reader can see — a pack's, the translator's —
 * is built through here.
 */
export function withLatinDigits(tag: string): string {
  return `${tag}-u-nu-latn`;
}
