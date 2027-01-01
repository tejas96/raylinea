/**
 * The format layer — `pack.formats` values and the four single rendering
 * implementations that consume them: money, non-money numbers, dates and times,
 * measurements, plus phone display from the same pack key.
 *
 * There is exactly one of each, product-wide. A surface that needs a formatted value imports
 * from here; it never composes its own, and `packages/ui` consumes these rather than restating
 * them (`ui` may import `domain`).
 */

export {
  formatClockAt,
  formatDate,
  formatDayMonth,
  formatMonthYear,
  formatTime,
  formatWeekday,
  monthNames,
  weekdayNames,
} from './datetime';
export { westernDigits } from './digits';
export { FIGURE_SLOT } from './figure-slot';
export {
  inLanguage,
  LANGUAGES,
  type LanguageFacts,
  type PackLabel,
  type PerLanguage,
  packLabel,
  UI_LANGUAGES,
  UI_SOURCE_LOCALE,
  type UiLanguage,
  uiLanguageOfTag,
  uiLanguageOrSource,
} from './languages';
export { formatArea, formatLength, formatWithUnit } from './measurement';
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
  formatCompact,
  formatNumber,
  isRenderableNumber,
  type Numberish,
  type NumberOptions,
  parseNumber,
  readFigure,
} from './number';
export type {
  CompactStep,
  FormatPack,
  MeasurementSystem,
  PhoneFormats,
} from './pack';
export { IN_FORMATS, MEASUREMENT_SYSTEMS, withLatinDigits } from './pack';
export {
  formatPhone,
  nationalNumber,
  type PhoneDigitsMismatch,
  type PhoneOptions,
  phoneDigitsMismatch,
  phoneE164Of,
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
export { packOnTenantTime } from './tenant-pack';
export { TRANSPORT_FAILURES, type TransportFailure } from './transport-failure';
export { localMinutes, MS_PER_DAY } from './zone';
