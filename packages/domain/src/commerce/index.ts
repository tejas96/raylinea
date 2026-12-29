/**
 * The commercial structure vocabularies — how this product is packaged and sold, market-neutral
 * and currency-free.
 *
 * Some say what a tenant is SOLD; some say what the platform pays for instead (`costs.ts`); two are the axes of the soft-block matrix (`soft-block.ts`), which says what a tenant may still do when they have not paid. The
 * second group exists because an absence reads as an oversight: a cost the product promised to
 * swallow has to be written down to stay swallowed.
 *
 * These are NOT a market-pack key. A pack key is a market FACT that varies per market; these are
 * the structure every market prices against, which is why launching a
 * market adds price rows and changes no product code. The numbers live in that market's price
 * book, and the lifecycle, the ledger and the entitlement gates live in billing.
 *
 * The tenant's DOCUMENT DEFAULTS sit here too: what every proposal
 * is made of before a tenant says otherwise — the section set, the terms, the timeline phases, the
 * two standard payment splits, and the one resolver that fills them in. Market-neutral, priced
 * against nothing, and read by both screens and the server.
 *
 * `STANDING_METER` is not exported on purpose. It exists to keep storage out of the per-cycle
 * bundle record, and the TYPE already carries that everywhere it matters — a
 * consumer reads the shape, never the exception behind it.
 */

export type { BillingNeed, BillingNeedsFacts } from './billing-needs';
export { billingNeedOf } from './billing-needs';
export type {
  BillingNotice,
  LadderStart,
  NoticeClock,
  NoticeDecision,
  NoticeLadder,
  ScheduledNotice,
} from './billing-notices';
export {
  BILLING_NOTICES,
  FINAL_WARNING_DAY,
  ladderBeginsAt,
  ladderOf,
  ladderStartOf,
  nextNotice,
  TRIAL_NUDGE_LEAD_DAYS,
  upcomingNotice,
} from './billing-notices';
export type { BillingStandingFacts, StandingRow } from './billing-standing';
export { billingStandingOf } from './billing-standing';
export type {
  BillingStripAudience,
  BillingStripFact,
  BillingStripGo,
  BillingStripInput,
  DunningRung,
  StripSignal,
} from './billing-strip';
export {
  billingStripAudienceOf,
  billingStripFactOf,
  TRIAL_CHIP_PROMINENT_DAYS,
} from './billing-strip';
export type { CancellationReason, CreditNoteArtefact } from './cancellation';
export {
  CANCELLATION_REASONS,
  creditNoteArtefactOf,
  REACTIVATION_PAGE_HOURS,
  REFUND_WINDOW_DAYS,
  reactivationPageExpiresAt,
  refundWindowClosesAt,
} from './cancellation';
export type { CapReading, CapStep } from './caps';
export { CAP_GRACE_DAYS, CAP_WARNING_PERCENT, capStepOf, capWarningReached } from './caps';
export type { ChargeFailed, ChargeStanding, ChargeSucceeded, SuccessEffect } from './charges';
export { failureMoves, successEffect } from './charges';
export type {
  AbsorbedCost,
  FreeUpstream,
  NeverMeteredCapability,
  ProxiedUpstream,
} from './costs';
export {
  ABSORBED_COSTS,
  FREE_UPSTREAMS,
  NEVER_METERED,
  PROXIED_UPSTREAMS,
} from './costs';
export type {
  BankDetails,
  BrandingInForce,
  BrandingSettings,
  BusinessProfileSettings,
  CompanyIdentity,
  DocumentDefaults,
  EffectiveSettings,
  EffectiveSettingsInput,
  Letterhead,
  LocaleInForce,
  ProposalTemplateSettings,
  Resolved,
  SettingSource,
  StoredProposalTemplate,
  StoredTimelineTemplate,
  TaxRegistration,
  TenantFacts,
  TenantHoliday,
  TenantSettings,
  TimelineTemplateSettings,
  TrancheLine,
  TrancheTemplate,
  TrancheTemplateContent,
  TrancheTemplateInForce,
} from './effective-settings';
export { absentFacts, resolveEffectiveSettings, SETTING_SOURCES } from './effective-settings';
export type {
  Entitlement,
  EntitlementCredit,
  EntitlementKey,
  EntitlementLimitKind,
  EntitlementOverrideKind,
  EntitlementSource,
} from './entitlements';
export {
  bookEntitlements,
  creditRefusal,
  ENTITLEMENT_KEYS,
  ENTITLEMENT_LIMIT_KINDS,
  ENTITLEMENT_OVERRIDE_KINDS,
  ENTITLEMENT_SOURCES,
  extendedTrialEndsAt,
  limitOf,
  storedLimit,
  TRIAL_EXTENSION_DAYS,
  withCredits,
} from './entitlements';
export type { InvoiceKind, InvoiceStatus } from './invoices';
export { INVOICE_KINDS, INVOICE_STATUSES } from './invoices';
export type { DueTimedCause, SubscriptionCause, SubscriptionClock } from './lifecycle';
export {
  billingPhaseAt,
  dueTimedCause,
  ENTITLEMENT_BUFFER_DAYS,
  entitledUntil,
  METERED_PAUSE_DAY,
  nextState,
  PAST_DUE_GRACE_DAYS,
  pastDueHaltsAt,
  SUBSCRIPTION_CAUSES,
  trialEndsAtFor,
} from './lifecycle';
export type { Meter } from './meters';
export { METERS } from './meters';
export type { AddOnVerdict, OverageAddOn, OverageAddOnStatus } from './overage';
export {
  ADD_ON_LEAD_DAYS,
  billedQuantityOf,
  OVERAGE_ADDON_STATUSES,
  OVERAGE_REACH_DAYS,
  OVERAGE_SETTLE_DAYS,
  UnbillableMeter,
} from './overage';
export type { PauseNotice, ResolvingAct } from './pause-notice';
export { pauseNoticeOf, RESOLVING_ACTS } from './pause-notice';
export type {
  CheckoutPurpose,
  HeldPlan,
  PlanChangeBlock,
  PlanChangeKind,
  PlanChangeStatus,
  ScheduledPlanChange,
} from './plan-change';
export {
  activeProjectsBlock,
  CHECKOUT_PURPOSES,
  PLAN_CHANGE_BLOCKS,
  PLAN_CHANGE_KINDS,
  PLAN_CHANGE_STATUSES,
  planChangeKindOf,
  SCHEDULED_PLAN_CHANGES,
  tierStepOf,
} from './plan-change';
export type { ProposalCover, ProposalSection } from './proposal-template-defaults';
export {
  DEFAULT_SECTIONS_INCLUDED,
  isProposalSection,
  isSectionFloor,
  PROPOSAL_SECTIONS,
  SECTION_FLOOR,
  sectionsIncluded,
} from './proposal-template-defaults';
export type {
  CoverCount,
  DraftPhase,
  TemplateDraft,
  TemplateEdit,
  TemplatePart,
  TemplateRefusal,
  TemplateSaved,
} from './proposal-template-draft';
export {
  COVER_COUNTS,
  EMPTY_PHASE,
  hasWords,
  TEMPLATE_PARTS,
  templateDraftOf,
  templateEdit,
} from './proposal-template-draft';
export type { PhaseRefusals, TemplateDefaults } from './proposal-template-page';
export {
  onPlatformTemplate,
  optionalSectionsShown,
  phaseRefusals,
  templateChanged,
  templatePartOrigin,
  templateRefusedPart,
  templateSendable,
  templateStanding,
  templateWritesOf,
  termsRefusal,
} from './proposal-template-page';
export type { DefaultsPart } from './proposal-template-parts';
export {
  ABOUT_COMPANY_LIMIT,
  DEFAULTS_PART_OF,
  DEFAULTS_PART_PAGE,
  DEFAULTS_PARTS,
} from './proposal-template-parts';
export type { TemplateSampleInput } from './proposal-template-sample';
export { TEMPLATE_SAMPLE_SUN, templateSampleSnapshot } from './proposal-template-sample';
export { appliesImmediately } from './repricing';
export type { RichTextBlock, RichTextSpan, RichTextValue } from './rich-text';
export { richTextParagraphs } from './rich-text';
export type { BillingCapability, BillingPhase, CapabilityStanding } from './soft-block';
export {
  BILLING_CAPABILITIES,
  BILLING_PHASES,
  capabilityStanding,
  isAlwaysOn,
  STATE_CAPABILITY_MATRIX,
} from './soft-block';
export type { BillingState } from './states';
export { BILLING_STATES, LIVE_BILLING_STATES } from './states';
export type { CountedCreation, Tier, TierCapacity, TierLimit } from './tiers';
export { COUNTED_CREATIONS, TIERS, tierBand } from './tiers';
export type { TimelinePhase } from './timeline-template-defaults';
export { PHASE_NAME_LIMIT, TIMELINE_PHASE_LIMIT } from './timeline-template-defaults';
export type { AllocationVerdict } from './tranche-allocation';
export { allocationVerdict, WHOLE_ALLOCATION } from './tranche-allocation';
export type {
  StandardTranche,
  StandardTrancheWords,
  TrancheLineDefault,
  TrancheTemplateDefault,
} from './tranche-template-defaults';
export {
  STANDARD_TRANCHES,
  standardTrancheTemplates,
  TRANCHE_LINE_LIMIT,
} from './tranche-template-defaults';
export type {
  TrancheCard,
  TrancheDraft,
  TrancheDraftLine,
  TrancheEdit,
  TrancheLineRead,
  TrancheRefusals,
  TrancheTemplateRead,
  TrancheTemplateWriteOf,
} from './tranche-template-page';
export {
  canAddTranche,
  canRemoveTranche,
  onSeededTermsOnly,
  trancheCardsOf,
  trancheDraftChanged,
  trancheDraftOf,
  trancheEdit,
  trancheNewDraft,
  tranchePreviewLines,
  trancheRefusals,
  trancheSendable,
  trancheStanding,
  trancheVerdictOf,
  trancheWriteOf,
} from './tranche-template-page';
export { isNonPaying, TRIAL_DAYS } from './trial';
export type { BilledLedgerMeter, CostLine, LedgerMeter } from './usage';
export {
  BILLED_LEDGER_METERS,
  BYTES_PER_GB,
  COST_LINES,
  isBilledMeter,
  LEDGER_METERS,
  METER_UNITS,
  RETIRED_LEDGER_METERS,
  storagePausesAboveGb,
  storageRefuses,
  usagePeriodKey,
} from './usage';
export type { CapHeldStep, UsageStep, UsageStepName } from './usage-steps';
export {
  bundleUsageStep,
  CAP_HELD_STEPS,
  cappedUsageStep,
  overageBillsOn,
  storageUsageStep,
  USAGE_STEPS,
} from './usage-steps';
