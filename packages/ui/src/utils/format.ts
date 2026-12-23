import { UI_SOURCE_LOCALE, type UiLanguage } from '@raylinea/contracts';
import {
  type FormatPack,
  formatArea,
  formatClockAt,
  formatCompact,
  formatCompactMoney,
  formatDate,
  formatDayMonth,
  formatFineLength,
  formatLength,
  formatMinorUnits,
  formatMinorUnitsPlainly,
  formatMoney,
  formatMoneyPlainly,
  formatMonthYear,
  formatNumber,
  formatPhone,
  formatRoofHeight,
  formatRoofLength,
  formatRoofSlope,
  formatSteelLength,
  formatTime,
  formatVolume,
  formatWeekday,
  formatWithUnit,
  IN_FORMATS,
  type MeasurementSystem,
  type MinorUnits,
  moneySymbol,
  monthNames,
  type Numberish,
  type NumberOptions,
  type PackWordKind,
  packWordOf,
  parseNumber,
  weekdayNames,
} from '@raylinea/domain';

/**
 * The design system's view of the format layer.
 *
 * **It implements nothing.** Every rule — the market's grouping, the compact ladder, the date
 * style, the tenant's timezone, Latin digits — lives once in `@raylinea/domain`'s `format/`
 * slice (`F3-19`: one rendering implementation per capability, product-wide). This file only
 * BINDS a pack to those functions so a component can call `format.money(n)` without carrying
 * the pack through every prop.
 *
 * It used to hold the implementation itself, plus its own India pack. That was written before
 * the domain slice existed and was the second copy `F3-19` forbids; the pack values moved to
 * `domain/format/pack.ts` (`F1-21`) and the maths beside them.
 */

export type { FormatPack, Numberish, NumberOptions };
export { IN_FORMATS };

export interface MarketFormat {
  /** The bound pack, so a consumer reads `pack.taxIdLabel` or `pack.phone` without a fallback. */
  pack: FormatPack;
  number: (value: Numberish, options?: NumberOptions) => string;
  /** A figure with a unit every reader reads alike, never parted from it: `585 W`, `24 kWp`, `50 mm`. */
  withUnit: (value: Numberish, unit: string, options?: NumberOptions) => string;
  money: (value: Numberish, options?: { fractionDigits?: number }) => string;
  /**
   * A whole-minor-unit amount (`MinorUnits`) printed TO the minor unit — the equation's figures, a
   * tranche, a receipt. `money` is for a major-unit figure that makes no minor-unit claim.
   */
  amount: (value: MinorUnits) => string;
  /**
   * A minor-unit amount as a HEADLINE reads it: a zero fraction left unsaid, a real one printed
   * whole, never rounded — `₹1,90,575`, `₹19,057.50`. `beside` names the other amounts of the same
   * column, which then share one form.
   */
  amountPlain: (value: MinorUnits, beside?: readonly MinorUnits[]) => string;
  /** The same headline form for a figure held in major units — a `QualifiedAmount`'s `value`. */
  moneyPlain: (value: Numberish, beside?: readonly Numberish[]) => string;
  /**
   * **The resolved symbol** — the pack's if it writes one, else Intl's, else the ISO code.
   * `NumberField` renders a money field's adornment from this, which is how no component ends
   * up owning a currency; `useFormat()` is the only way to reach it.
   */
  currencySymbol: string;
  symbolPosition: 'before' | 'after';
  compact: (value: Numberish) => string;
  compactMoney: (value: Numberish) => string;
  /**
   * A phone as a reader sees it — E.164 in, the market's dial code and grouping out.
   * `+919845027746` → `+91 98450 27746`. Pass `nsn` for the national number alone.
   */
  phone: (value: string, options?: { nsn?: boolean }) => string;
  /** `17:00` → `17:00` or `5:00 PM` by the pack's clock. Storage stays 24-hour. */
  time: (hhmm: string) => string;
  /** A day whose year goes without saying. */
  dayMonth: (value: string | number) => string;
  /** A date in the pack's style and zone, its month in the reader's words — `12 मार्च 2026`. */
  date: (value: string | Date) => string;
  /** A calendar heading, its month in the reader's words — `March 2026`. */
  monthYear: (value: string | Date) => string;
  /** When an event happened, by the pack's clock and zone — `16:12`. */
  clockAt: (value: string) => string;
  /** A short length held in metres, in the reader's system — `14 cm`, `5.5 in` (`F3-23`). */
  fineLength: (metres: number, system: MeasurementSystem) => string;
  /** A length held in metres, in the reader's system, to `digits` places (one by default) — `10 m`, `20 ft` (`F3-23`). */
  length: (metres: number, system: MeasurementSystem, digits?: number) => string;
  /** A roof edge's length: traced `~7.8 m`, set `8.20 m`, or `26 ft 11 in` (`T-M05-002`). */
  roofLength: (metres: number, system: MeasurementSystem, traced: boolean) => string;
  /** A roof's height: `3.0 m`, `9 ft 10 in` (`T-M05-002`). */
  roofHeight: (metres: number, system: MeasurementSystem) => string;
  /** A length of the steel: `2.05 m`, `6′ 9″` (`T-M05-005`). */
  steelLength: (metres: number, system: MeasurementSystem) => string;
  /** An area held in square metres, whole unless `digits` asks for more: `66 m²`, `706 sq ft`. */
  area: (squareMetres: number, system: MeasurementSystem, digits?: number) => string;
  /** A volume held in cubic metres, to `digits` places (whole by default): `1.25 m³`, `44.1 cu ft`. */
  volume: (cubicMetres: number, system: MeasurementSystem, digits?: number) => string;
  /** A roof's slope: `30°`, or `3/12 · 14°` where feet are used (`T-M05-002`). */
  roofSlope: (degrees: number, system: MeasurementSystem) => string;
  /** A day's name in the reader's words, on the pack's zone — `Monday`. */
  weekday: (value: string) => string;
  /** Resolved ISO week start, 1 = Monday … 7 = Sunday. `Calendar`'s first column reads this. */
  firstDayOfWeek: number;
  /** 12 month names in calendar order, in the reader's words. */
  monthNames: (style?: 'long' | 'short' | 'narrow') => string[];
  /** 7 weekday names in the reader's words, **starting at `firstDayOfWeek`** — a grid's columns. */
  weekdayNames: (style?: 'narrow' | 'short' | 'long') => string[];
  /** Strips grouping and symbols so a typed amount parses back to a number. */
  parseNumber: (input: string | number) => number | null;
  /**
   * A market word in the reader's language — a project stage, a waited-on party, a wait's reason,
   * a checklist row, an install step — or the key itself where the pack declares none.
   */
  word: (kind: PackWordKind, key: string) => string;
}

/**
 * Binds a market pack and the reader's language to the domain implementations. A market overrides
 * by supplying a pack; the language names a date's month and weekday and nothing else (`F3-22`).
 */
export function createFormat(
  pack: FormatPack = IN_FORMATS,
  language: UiLanguage = UI_SOURCE_LOCALE,
): MarketFormat {
  return {
    pack,
    number: (value, options) => formatNumber(pack, value, options),
    withUnit: (value, unit, options) => formatWithUnit(pack, value, unit, options),
    money: (value, options) => formatMoney(pack, value, { digits: options?.fractionDigits }),
    amount: (value) => formatMinorUnits(pack, value),
    amountPlain: (value, beside) => formatMinorUnitsPlainly(pack, value, beside),
    moneyPlain: (value, beside) => formatMoneyPlainly(pack, value, beside),
    currencySymbol: moneySymbol(pack),
    symbolPosition: pack.symbolPosition,
    compact: (value) => formatCompact(pack, value),
    compactMoney: (value) => formatCompactMoney(pack, value),
    phone: (value, options) => formatPhone(pack, value, { nationalOnly: options?.nsn }),
    time: (hhmm) => formatTime(pack, hhmm),
    dayMonth: (value) => formatDayMonth(pack, value, language),
    date: (value) => formatDate(pack, value, language),
    monthYear: (value) => formatMonthYear(pack, value, language),
    clockAt: (value) => formatClockAt(pack, value),
    fineLength: (metres, system) => formatFineLength(pack, metres, system),
    length: (metres, system, digits) => formatLength(pack, metres, system, digits),
    roofLength: (metres, system, traced) => formatRoofLength(pack, metres, system, traced),
    roofHeight: (metres, system) => formatRoofHeight(pack, metres, system),
    steelLength: (metres, system) => formatSteelLength(pack, metres, system),
    area: (squareMetres, system, digits) => formatArea(pack, squareMetres, system, digits),
    volume: (cubicMetres, system, digits) => formatVolume(pack, cubicMetres, system, digits),
    roofSlope: (degrees, system) => formatRoofSlope(pack, degrees, system),
    weekday: (value) => formatWeekday(pack, value, language),
    firstDayOfWeek: pack.firstDayOfWeek,
    monthNames: (style) => monthNames(pack, language, style),
    weekdayNames: (style) => weekdayNames(pack, language, style),
    parseNumber,
    word: (kind, key) => packWordOf(pack, kind, key, language) ?? key,
  };
}

/** The shipped default — India, the one authored pack at launch (`F1-06`). */
export const IN_FORMAT: MarketFormat = createFormat(IN_FORMATS);
