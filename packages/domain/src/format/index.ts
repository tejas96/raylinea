/**
 * The format layer — `pack.formats` values and the four single rendering
 * implementations that consume them: money, non-money numbers, dates and times,
 * measurements, plus phone display from the same pack key.
 *
 * There is exactly one of each, product-wide. A surface that needs a formatted value imports
 * from here; it never composes its own, and `packages/ui` consumes these rather than restating
 * them (`ui` may import `domain`).
 */

export { DATE_FORMS, type DateForm, inDateForm } from './date-forms';
export {
  dayAt,
  formatClockAt,
  formatDate,
  formatDateRange,
  formatDayMonth,
  formatLongDate,
  formatMonthYear,
  formatTime,
  formatWeekday,
  monthNames,
  timeAt,
  weekdayNames,
  type Zoned,
} from './datetime';
export { westernDigits } from './digits';
export { FIGURE_SLOT } from './figure-slot';
export { formatFileSize } from './file-size';
export { dayAfter, instantOf, minutesOf, monthsAfter, weekdayOf } from './instant';
export {
  directionOf,
  isUiLanguage,
  LANGUAGES,
  type LanguageFacts,
  LIVE_LANGUAGES,
  languageRead,
  languagesOffered,
  matchLanguage,
  type PackLabel,
  type Script,
  scriptOf,
  UI_LANGUAGES,
  UI_SOURCE_LOCALE,
  type UiLanguage,
  type WholeLanguage,
  wholeLanguageOf,
} from './languages';
export { formatArea, formatLength, formatTemperature, formatWithUnit } from './measurement';
export {
  formatCompactMoney,
  formatMinorUnits,
  formatMinorUnitsPlainly,
  formatMoney,
  formatMoneyPlainly,
  type MoneyOptions,
  moneySymbol,
} from './money';

export {
  decimalMarkOf,
  formatCompact,
  formatNumber,
  formatPercent,
  isRenderableNumber,
  type Numberish,
  type NumberOptions,
  readAmount,
  readFigure,
} from './number';
export type {
  CompactStep,
  DatePatterns,
  FormatPack,
  MeasurementSystem,
  PhoneFormats,
} from './pack';
export { MEASUREMENT_SYSTEMS, withLatinDigits } from './pack';
export {
  formatPhone,
  isMobile,
  isPhone,
  type PhoneOptions,
  phoneBoxCode,
  phoneFieldE164Of,
} from './phone';

export { canonicalJson } from './same-content';
export {
  type FamilyCoverage,
  lineBoxRaisedTo,
  type ScriptRun,
  type ScriptStack,
  splitScriptRuns,
} from './scripts';
export { isTimeZone, packOnTenantTime, startZone } from './tenant-pack';
export { TRANSPORT_FAILURES, type TransportFailure } from './transport-failure';
export { type TimeSlots, timesFor } from './typed-time';
export { isFirstWorkday, workDaysOf } from './week';
export { localMinutes, zoneName } from './zone';
