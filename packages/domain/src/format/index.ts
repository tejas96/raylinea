/**
 * The format layer — `pack.formats` values and the four single rendering
 * implementations that consume them: money, non-money numbers, dates and times,
 * measurements, plus phone display from the same pack key.
 *
 * There is exactly one of each, product-wide. A surface that needs a formatted value imports
 * from here; it never composes its own, and `packages/ui` consumes these rather than restating
 * them (`ui` may import `domain`).
 */

export { APPEARANCES, type Appearance, appearanceOf } from './appearance';
export {
  type AdministrativeArea,
  type AdministrativeDistrict,
  AREA_GRAINS,
  type AreaGrain,
  type AreaRef,
  areaOf,
  type Coordinate,
  type LocatedArea,
  locateArea,
} from './areas';
export { IN_AREAS } from './areas-in';
export {
  CHECKLIST_ROW_MAKERS,
  type ChecklistRow,
  type ChecklistRowMaker,
  checklistForDeal,
  IN_DOCUMENT_CHECKLIST,
} from './checklist';
export { csvText } from './csv';
export {
  formatClockAt,
  formatDate,
  formatDayMonth,
  formatMonthYear,
  formatTime,
  formatWeekday,
  isTenantToday,
  monthNames,
  weekdayNames,
} from './datetime';
export { westernDigits } from './digits';
export {
  BASIS_LINES,
  type BasisLine,
  basisLineOf,
  type DocumentBasis,
  RULED_DISCLOSURES,
  type RuledDisclosure,
  tierFitsBasis,
} from './disclosure';
export {
  ENERGY_DATABASES,
  type EnergyDatabase,
  type EnergySource,
  ESTIMATE_TOLERANCE_PERCENT,
  energySourceOf,
  inLadderOrder,
} from './energy-source';
export { FIGURE_SLOT } from './figure-slot';
export {
  type CurrentInputs,
  type Freshness,
  type FreshnessWarning,
  freshnessOf,
  type InputPins,
  issueBlockedBy,
  PINNED_INPUTS,
  type PinnedInput,
  UNCHECKED,
} from './freshness';
export { type CalendarDate, holidaysInForce, isHoliday } from './holidays';
export {
  type HomeTariff,
  type HomeTariffStep,
  homeTariffOf,
  IN_HOME_TARIFFS,
} from './home-tariff';
export { IN_INSTALL_STEPS, type InstallStepRow, installStepLabel } from './install-steps';
export {
  inLanguage,
  LANGUAGES,
  type LanguageFacts,
  PAPER_LANGUAGE,
  type PackLabel,
  type PerLanguage,
  packLabel,
  UI_LANGUAGES,
  UI_SOURCE_LOCALE,
  type UiLanguage,
  uiLanguageOfTag,
  uiLanguageOrSource,
} from './languages';
export {
  formatArea,
  formatLength,
  formatWithUnit,
  PROCUREMENT_SYSTEM,
  resolveMeasurementSystem,
} from './measurement';
export {
  formatCompactMoney,
  formatMinorUnits,
  formatMinorUnitsPlainly,
  formatMoney,
  formatMoneyPlainly,
  type MoneyOptions,
  moneySymbol,
} from './money';
export { firstDayOf, MONTHS_PER_YEAR, type Month, monthOf, monthShifted, monthSpan } from './month';
export {
  formatCompact,
  formatNumber,
  isRenderableNumber,
  type Numberish,
  type NumberOptions,
  parseNumber,
  readFigure,
} from './number';
export { AGENT_CALL_WINDOW, type ObservationWindow } from './observation-window';
export type {
  CompactStep,
  FormatPack,
  MeasurementSystem,
  PhoneFormats,
} from './pack';
export { IN_FORMATS, MEASUREMENT_SYSTEMS, withLatinDigits } from './pack';
export { PACK_WORD_KINDS, type PackWordKind, packWordOf } from './pack-words';
export {
  formatPhone,
  nationalNumber,
  type PhoneDigitsMismatch,
  type PhoneOptions,
  phoneDigitsMismatch,
  phoneE164Of,
  phoneFieldE164Of,
} from './phone';
export { type PowerUnit, type ScaledPower, scaledPower } from './power';
export {
  PROJECTION_ASSUMPTIONS,
  type ProjectionAssumption,
  type ProjectionAssumptions,
  type StatedAssumption,
  statedAssumptions,
} from './projection';
export {
  type ForecastLikelihood,
  forecastLikelihoodOf,
  IN_PROPOSAL_FACTS,
  type ProposalMarketFacts,
} from './proposal-facts';
export {
  compactQualified,
  PROVENANCE_STANDINGS,
  PROVENANCE_TIERS,
  type ProvenanceStanding,
  type ProvenanceTier,
  type QualifiedAmount,
  type Qualifier,
  qualifiers,
  qualifyMinorUnits,
  qualifyMoney,
  STATED_FIGURE_TIER,
  weakestTier,
} from './qualified';
export { canonicalJson, sameContent } from './same-content';
export {
  type FamilyCoverage,
  isBrandFaceRun,
  lineBoxRaisedTo,
  type ScriptRun,
  type ScriptStack,
  splitScriptRuns,
} from './scripts';
export { PHASE_COUNT, SUPPLY_PHASES, type SupplyPhase } from './supply-phase';
export { packOnTenantTime } from './tenant-pack';
export { TRANSPORT_FAILURES, type TransportFailure } from './transport-failure';
export {
  IN_UTILITIES,
  operatorsForArea,
  operatorsForRegion,
  typicalWait,
  type UtilityDirectory,
  type UtilityRegion,
  type UtilityWait,
} from './utility';
export {
  type BlockerPartyLabel,
  type BlockerReasonLabel,
  blockerPartyLabel,
  blockerReasonLabel,
  type DisplayVocabulary,
  IN_VOCABULARY,
  isSkippableStage,
  type PaymentModeLabel,
  paymentModeLabel,
  type StageLabel,
  stageLabel,
} from './vocabulary';
export {
  calendarDayAfter,
  localDate,
  localInstant,
  localMinutes,
  MS_PER_DAY,
  nextLocalTime,
} from './zone';
