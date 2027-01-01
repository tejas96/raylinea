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
  type EnergyMarketFacts,
  type StartPercent,
  WIRED_LOSSES,
  type WiredLoss,
} from './energy-facts';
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
  feetAndInches,
  formatArea,
  formatFineLength,
  formatLength,
  formatRoofHeight,
  formatRoofLength,
  formatRoofSlope,
  formatSteelLength,
  formatVolume,
  formatWithUnit,
  LENGTH_STEP,
  METRES_PER_FOOT,
  MM_PER_M,
  metresOfFeetAndInches,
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
export type { LoadRaiseRule, NetMeteringMarks, PanelMarketFacts } from './panel-facts';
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
export {
  IN_ROOF_FACTS,
  ROOF_FACTS_DEFAULT,
  type RoofMarketFacts,
  SETBACK_MEASURES,
  type SetbackByEdge,
  type SetbackMeasure,
} from './roof-facts';
export { canonicalJson, sameContent } from './same-content';
export {
  type FamilyCoverage,
  isBrandFaceRun,
  lineBoxRaisedTo,
  type ScriptRun,
  type ScriptStack,
  splitScriptRuns,
} from './scripts';
export {
  mayReachCustomer,
  SIGN_OFF_DECISIONS,
  SIGN_OFF_STATES,
  type SignOff,
  type SignOffDecision,
  type SignOffRecord,
  type SignOffStateKind,
  signOffOf,
} from './sign-off';
export {
  type EdgeStripRule,
  STEEL_FACT_GROUPS,
  STEEL_FIXINGS,
  type SteelBoltStart,
  type SteelFactGroup,
  type SteelFixing,
  type SteelFixingSize,
  type SteelHeightBand,
  type SteelMarketFacts,
  type SteelSectionFact,
  type SteelTorqueRow,
  type WalkwayBuild,
  type WalkwayRule,
} from './steel-facts';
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
export { type PapersAsked, papersAskedBy, type UtilityPapers } from './utility-papers';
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
export { LADDER_GUARD_ISO, ladderGuardOf } from './walkway-rules';
export {
  type CableTable,
  type HeightStep,
  LOAD_COUNTED,
  type LoadCounted,
  type StringFacts,
  type WiringMarketFacts,
} from './wiring-facts';
export {
  calendarDayAfter,
  isTimeZone,
  localDate,
  localInstant,
  localMinutes,
  MS_PER_DAY,
  nextLocalTime,
} from './zone';
