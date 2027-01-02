/**
 * Proposals: the one commercial document on a lead — its eleven-step field set, how each
 * step stands, the status machine and what a screen reads of it. The money block, the Generate
 * checklist, the projections, the built-in yield and the number are the server's (`./server`); their TYPES are here, because a screen renders what the server sent.
 */

export type { BuiltInYield, BuiltInYieldTable } from './built-in-yield';
export type {
  GenerateBlock,
  GenerateVerdict,
  GenerateWarning,
  RequiredField,
  SkippedCheck,
  SkipReason,
} from './checklist-findings';
export { REQUIRED_FIELDS, SKIP_REASONS } from './checklist-findings';
export {
  COMPONENT_CATEGORIES,
  COUNTED_COMPONENT_CATEGORIES,
  type ComponentCategory,
  isCountedCategory,
  isSavedPartKind,
  MANDATORY_COMPONENT_CATEGORIES,
  SAVED_PART_KINDS,
  type SavedPartKind,
} from './component-category';
export { PROPOSAL_ENGINES } from './computation';
export type { DesignCardShown, DesignPartShown, DesignPriceShown } from './design-card';
export {
  DESIGN_PRICE_WAITS,
  type DesignBattery,
  type DesignBehind,
  type DesignMonths,
  type DesignPrice,
  designLossesPrinted,
  designMonthsAt,
  designMonthsStated,
  hasBatteryApart,
  isDesignPart,
  type PrintedDesign,
  type ProposalDesign,
  type ProposalExtra,
  partsWithoutDesign,
  proposalBasisOf,
  statedBattery,
  type WaitingDesignPrice,
} from './design-facts';
export {
  type CustomerLossName,
  customerLosses,
  lossesOneByOne,
  type PrintedLosses,
} from './design-losses';
export {
  type ProposalSheet,
  proposalSheetsOf,
  type SheetFields,
  sheetKey,
  sheetNumber,
} from './document-sheets';
export {
  bestMonth,
  capacityChangedSinceEdit,
  isMonthlyFigures,
  systemMonthlyKwh,
  yearlyKwh,
} from './energy';
export type {
  BankFields,
  BatteryFields,
  CompanyFields,
  ComponentLine,
  ComponentPrint,
  DiscountFields,
  EmiFields,
  FinancialFields,
  MaintenancePlan,
  MonthlyFigures,
  PaymentFields,
  PerformanceFields,
  ProposalCompanyFacts,
  ProposalDealFacts,
  ProposalFieldSet,
  ProposalPhase,
  SystemFields,
} from './field-set';
export type {
  ForecastStageRow,
  OpenProposalValue,
  PipelineForecast,
} from './forecast';
export { FORECAST_STAGES, type ForecastStage } from './forecast-stage';
export {
  HOUSE_3D_LOOK_NAMES,
  HOUSE_3D_SURFACES,
  type House3dCast,
  type House3dFacts,
  type House3dPlace,
  type House3dSurface,
  house3dPlaceOf,
} from './house-3d';
export {
  HOUSE_3D_SUN_STEP_MINUTES,
  type House3dSunLine,
  house3dStillSunOf,
  house3dSunAt,
  house3dSunLineOf,
} from './house-3d-sun';
export {
  HOUSE_3D_FILES,
  HOUSE_PICTURE_KINDS,
  HOUSE_PICTURES,
  type House3d,
  type House3dFile,
  type HousePicture,
  type HousePictureKind,
  type HousePictures,
  type HouseSeen,
  type HouseWanted,
  houseFileTypeOf,
  type KeptPicture,
  NOTHING_WANTED,
  type PicturedHouse,
  type PrintedHouse,
  type PrintedHouse3d,
  type PrintedSun,
  picturedHouseOf,
  SUN_DAYS_READ,
  SUN_PICTURES,
  type SunPicture,
  sunPictureOf,
  wantsAny,
} from './house-pictures';
export {
  type HouseSunRead,
  type HouseSunShown,
  houseSunShown,
  type ShadeTaken,
  type SunHourShown,
} from './house-sun-shown';
export {
  type ListSlice,
  type PriceSheet,
  type PriceSheetFields,
  priceSheetsOf,
  timelineSheetsOf,
} from './list-sheets';
export { incentiveOfferedTo, trancheDueStages } from './market-choices';
export type {
  ProposalIncentive,
  ProposalMargin,
  ProposalMoney,
  ProposalMoneyFigures,
  ProposalMoneyInput,
} from './money';
export { PROPOSAL_MONEY_LINES, type ProposalMoneyLineKey } from './money-lines';
export {
  brandsPicked,
  type CoverLineFacts,
  coverLineFacts,
  type IncludedLine,
  includedInPrice,
  namesAlternatives,
  namesSeveralTogether,
  panelCountOf,
  readsAsAlternatives,
  sectionCountOf,
  takesOneMoreBrand,
  timelineDays,
} from './narrative';
export type { ProposalEmi, ProposalSavings, SavingsInput } from './projections';
export type {
  FrozenCompanyFacts,
  FrozenGeneration,
  ProposalDraftValueSet,
  ProposalVersionSnapshot,
} from './snapshot';
export {
  type DraftProgress,
  draftProgress,
  emptyCategories,
  requiredCategories,
  type StandingFacts,
  stepStandings,
  type TemplateFilledSteps,
} from './standing';
export { PROPOSAL_START_MODES, type ProposalStartMode } from './start-mode';
export {
  answerProposal,
  type DealStanding,
  liveOnItsLead,
  PROPOSAL_ACT_REFUSALS,
  PROPOSAL_STATUSES_ON_A_LINK,
  type ProposalActRefusal,
  type ProposalActResult,
  type ProposalShareResult,
  type ProposalStatusFacts,
  shareProposal,
  statusWhenLeadCloses,
  statusWhenSuperseded,
  type WonBasis,
  withdrawProposal,
  wonBasisOf,
} from './status';
export {
  isPageOptional,
  isProposalPage,
  PAGES_ALWAYS_PRINTED,
  PROPOSAL_PAGES,
  PROPOSAL_STEPS,
  type ProposalPage,
  type ProposalStep,
  pagesPrinted,
  presentedSteps,
  QUICK_STEPS,
  STEP_PAGE,
  STEP_STANDINGS,
  type StepStanding,
  sectionOfPage,
  stepNumberOf,
} from './steps';
export type {
  FieldSetEnvelope,
  ProposalDesignEnvelope,
  VersionSnapshotEnvelope,
} from './stored-envelope';
export { lacksBattery, needsBattery, SYSTEM_TYPES, type SystemType } from './system-type';
export type { TemplateFillInput } from './template-fill';
export { termsChars, termsEstimate, termsFitTheirPages, termsPagesOf } from './terms-pages';
export {
  forecastStageOf,
  listFilterOf,
  matchesListFilter,
  PROPOSAL_ENTRY_FILTERS,
  PROPOSAL_LIST_FILTERS,
  PROPOSAL_STANDINGS,
  type ProposalEntryFilter,
  type ProposalListFilter,
  type ProposalStanding,
  proposalStandingOf,
  type StandingEvidence,
} from './tracked-standing';
export { lastValidDayOf, termsValidityDays } from './validity';
export type { VersionChange, VersionDiff, VersionFactValue } from './version-diff';
export { VERSION_FACTS, type VersionFact } from './version-facts';
export {
  type VersionShare,
  type VersionsOnLink,
  versionAwaitingShare,
  versionsOnLink,
} from './version-on-link';
export {
  COMPONENT_LINE_SOURCES,
  COVER_PICTURES,
  type ComponentLineSource,
  type CoverPicture,
  type CoverPictureKey,
  DEAL_CARD_STATES,
  DEFAULT_COVER_PICTURE,
  type DealCardState,
  DISCOUNT_MODES,
  type DiscountMode,
  FILL_ORIGINS,
  type FillOrigin,
  INVERTER_TYPES,
  type InverterType,
  MAINTENANCE_KINDS,
  type MaintenanceKind,
  PROPOSAL_ANSWERS,
  PROPOSAL_LIMITS,
  PROPOSAL_STATUSES,
  PROPOSAL_TYPES,
  PROPOSAL_VALIDITY_DAYS,
  type ProposalAnswer,
  type ProposalStatus,
  type ProposalType,
  SHARE_CHANNELS,
  type ShareChannel,
  VERSION_TRIGGERS,
  type VersionTrigger,
} from './vocabulary';
