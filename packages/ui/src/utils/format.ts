import type { UiLanguage } from '@raylinea/contracts';
import {
  dayAt,
  directionOf,
  type FormatPack,
  formatArea,
  formatClockAt,
  formatCompact,
  formatCompactMoney,
  formatDate,
  formatDateRange,
  formatDayMonth,
  formatFileSize,
  formatLength,
  formatLongDate,
  formatMinorUnits,
  formatMinorUnitsPlainly,
  formatMoney,
  formatMoneyPlainly,
  formatMonthYear,
  formatNumber,
  formatPercent,
  formatPhone,
  formatTemperature,
  formatTime,
  formatWeekday,
  formatWithUnit,
  type MeasurementSystem,
  type MinorUnits,
  moneySymbol,
  monthNames,
  type Numberish,
  type NumberOptions,
  type TimeSlots,
  timesFor,
  weekdayNames,
} from '@raylinea/domain';

/**
 * The design system's view of the format layer.
 *
 * **It implements nothing.** Every rule — the market's grouping, the compact ladder, the date
 * style, the tenant's timezone, Latin digits — lives once in `@raylinea/domain`'s `format/`
 * slice (one rendering implementation per capability, product-wide). This file only
 * BINDS a pack to those functions so a component can call `format.money(n)` without carrying
 * the pack through every prop.
 */

export type { FormatPack };

export interface MarketFormat {
  /** The bound pack, so a consumer reads `pack.phone` without a fallback. */
  pack: FormatPack;
  number: (value: Numberish, options?: NumberOptions) => string;
  /** A figure with a unit every reader reads alike, never parted from it: `585 W`, `24 kWp`, `50 mm`. */
  withUnit: (value: Numberish, unit: string, options?: NumberOptions) => string;
  /** A rate in hundredths of a percent, as a tax is kept: `890` is `8.9%`, or `8,9 %`. */
  percent: (rate: number) => string;
  money: (value: Numberish, options?: { fractionDigits?: number }) => string;
  /**
   * A whole-minor-unit amount (`MinorUnits`) printed TO the minor unit. `money` is for a major-unit figure that makes no minor-unit claim.
   */
  amount: (value: MinorUnits) => string;
  /**
   * A minor-unit amount as a HEADLINE reads it: a zero fraction left unsaid, a real one printed
   * whole, never rounded — `₹1,90,575`, `₹19,057.50`. `beside` names the other amounts of the same
   * column, which then share one form.
   */
  amountPlain: (value: MinorUnits, beside?: readonly MinorUnits[]) => string;
  /** The same headline form for a figure held in major units. */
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
  /** A date as a letter or a contract writes it: `12 March 2026`, `12. März 2026`. */
  longDate: (value: string | Date) => string;
  /** Two days and all between them, what they share said once: `1–31 Mar 2026`. */
  dateRange: (from: string, to: string) => string;
  /** The times a person can mean by what they typed, the likeliest first, as `HH:mm`. */
  timesFor: (typed: string, slots: TimeSlots) => readonly string[];
  /** A calendar heading, its month in the reader's words — `March 2026`. */
  monthYear: (value: string | Date) => string;
  /** When an event happened, by the pack's clock and zone — `16:12`. */
  clockAt: (value: string) => string;
  /** The company's day an instant falls on, as `YYYY-MM-DD`. */
  dayAt: (value: string | number) => string;
  /** A file's size: `640 KB`, `2.4 MB`. */
  fileSize: (bytes: number) => string;
  /**
   * A length held in metres, to `digits` places (one by default) — `10 m`, `20 ft`. It reads in the system
   * that the pack has (`useCompanyPack` puts the person's own there), unless a part names another.
   */
  length: (metres: number, system?: MeasurementSystem, digits?: number) => string;
  /** An area held in square metres, whole unless `digits` asks for more: `66 m²`, `706 sq ft`. */
  area: (squareMetres: number, system?: MeasurementSystem, digits?: number) => string;
  /** A temperature held in degrees Celsius: `21 °C`, `70 °F`. */
  temperature: (celsius: number, system?: MeasurementSystem, digits?: number) => string;
  /** A day's name in the reader's words, on the pack's zone — `Monday`. */
  weekday: (value: string, style?: 'long' | 'short') => string;
  /** Resolved ISO week start, 1 = Monday … 7 = Sunday. `Calendar`'s first column reads this. */
  firstDayOfWeek: number;
  /** 12 month names in calendar order, in the reader's words. */
  monthNames: (style?: 'long' | 'short' | 'narrow') => string[];
  /** 7 weekday names in the reader's words, **starting at `firstDayOfWeek`** — a grid's columns. */
  weekdayNames: (style?: 'narrow' | 'short' | 'long') => string[];
}

/**
 * A figure reads from left to right in every language. In a line that runs the other way it is held
 * apart by two unseen marks, or `96 kWp` turns round to `kWp 96`.
 */
const heldApart = (figure: string) => `\u2066${figure}\u2069`;
const asItIs = (figure: string) => figure;

/**
 * Binds a market pack and the reader's language to the domain implementations. A market overrides
 * by supplying a pack; the language names a date's month and weekday, and says which way a line runs.
 *
 * What goes into an input is not taken from here but from the domain, since a hidden mark there would
 * be typed over: only a phone's national number (`nsn`) comes bare.
 */
export function createFormat(pack: FormatPack, language: UiLanguage): MarketFormat {
  const figure = directionOf(language) === 'rtl' ? heldApart : asItIs;
  return {
    pack,
    number: (value, options) => figure(formatNumber(pack, value, options)),
    withUnit: (value, unit, options) => figure(formatWithUnit(pack, value, unit, options)),
    percent: (rate) => figure(formatPercent(pack, rate)),
    money: (value, options) =>
      figure(formatMoney(pack, value, { digits: options?.fractionDigits })),
    amount: (value) => figure(formatMinorUnits(pack, value)),
    amountPlain: (value, beside) => figure(formatMinorUnitsPlainly(pack, value, beside)),
    moneyPlain: (value, beside) => figure(formatMoneyPlainly(pack, value, beside)),
    currencySymbol: moneySymbol(pack),
    symbolPosition: pack.symbolPosition,
    compact: (value) => figure(formatCompact(pack, value)),
    compactMoney: (value) => figure(formatCompactMoney(pack, value)),
    phone: (value, options) =>
      options?.nsn === true
        ? formatPhone(pack, value, { nationalOnly: true })
        : figure(formatPhone(pack, value)),
    time: (hhmm) => figure(formatTime(pack, hhmm)),
    dayMonth: (value) => formatDayMonth(pack, value, language),
    date: (value) => formatDate(pack, value, language),
    longDate: (value) => formatLongDate(pack, value, language),
    dateRange: (from, to) => formatDateRange(pack, from, to, language),
    timesFor: (typed, slots) => timesFor(pack, typed, slots),
    monthYear: (value) => formatMonthYear(pack, value, language),
    clockAt: (value) => figure(formatClockAt(pack, value)),
    dayAt: (value) => dayAt(pack, value),
    fileSize: (bytes) => figure(formatFileSize(pack, bytes)),
    length: (metres, system, digits) => figure(formatLength(pack, metres, system, digits)),
    area: (squareMetres, system, digits) => figure(formatArea(pack, squareMetres, system, digits)),
    temperature: (celsius, system, digits) =>
      figure(formatTemperature(pack, celsius, system, digits)),
    weekday: (value, style) => formatWeekday(pack, value, language, style),
    firstDayOfWeek: pack.firstDayOfWeek,
    monthNames: (style) => monthNames(language, style),
    weekdayNames: (style) => weekdayNames(pack, language, style),
  };
}
