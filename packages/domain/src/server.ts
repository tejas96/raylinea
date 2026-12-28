/**
 * @raylinea/domain/server — the money computations, for the server alone.
 *
 * Every money figure is computed server-side; no device computes, assigns or finalises
 * one. The index is what every screen bundles, so a function that works out a NEW figure lives
 * here instead, and dependency-cruiser's `devices-never-compute-money` refuses this entry to every
 * package a device bundles. Their TYPES stay on the index: a screen renders what the server sent.
 *
 * Belongs here: a function that computes a money figure — even one that returns only a verdict
 * about it —, a business-identifier formatter when one is written, and what the api alone asks of an
 * outside source. Never here: a pack, a
 * formatter, a reducer, anything a screen needs.
 */

export {
  type BomCost,
  bomCostOf,
  type Cost,
  type CostSum,
  type LineCost,
  type LineToPrice,
} from './catalog/bom-cost';
export { readImportPrice } from './catalog/import-cells';
export { matchImportRows } from './catalog/import-matching';
export { readReleaseSnapshot } from './catalog/release';
export { resolveCatalogItem } from './catalog/resolve';
export { addOnVerdict, overageAddOns } from './commerce/overage-amounts';
export { PREVIEW_CONTRACT_VALUE, previewTrancheAmounts } from './commerce/tranche-preview';
export { judgeLeadImportRows, readLeadImportRow } from './crm/lead-import-rows';
export {
  type CodeFactTable,
  type CodeFactTables,
  codeFactTablesOf,
} from './format/district-facts';
export {
  type DistrictTable,
  districtFactOf,
  type QuakeZoneShare,
  type StationRecords,
  type WindBand,
} from './format/district-table';
export { ENERGY_PLANE_FACINGS_DEG, ENERGY_PLANE_TILTS_DEG } from './format/energy-source';
export { amountBeforeRate, applyRate, proportionOf } from './money/basis-points';
export { reconcileMinorUnits, resolvePayable } from './money/equation';
export {
  amountForQuantity,
  minorUnitsToDecimal,
  sumMinorUnits,
} from './money/minor-units';
export { dayRate, partCycleCharge } from './money/part-cycle';
export { scheduleInForce } from './payments/in-force';
export { chatRequestUri, receiptNumberOf, upiRequestUri } from './payments/request';
export { splitSchedule } from './payments/schedule';
export { projectMoneyOf, trancheStandingOf } from './payments/standing';
export { tenMonthYearly } from './pricing/book';
export { clearsCogsFloor, metersBelowCogsFloor } from './pricing/cogs';
export { projectNumberOf } from './projects/number';
export { builtInMonthlyYield } from './proposals/built-in-yield';
export { IN_BUILT_IN_YIELD } from './proposals/built-in-yield-in';
export { builtInYieldTableOf } from './proposals/built-in-yield-tables';
export { generateVerdict } from './proposals/checklist';
export { designCostOf } from './proposals/design-facts';
export {
  type DesignFill,
  type DesignTaken,
  designTaken,
  filledFromDesign,
  knownPriceFor,
  type PartTaken,
  replacesAnything,
  type Stands,
  type TypedStays,
  typedStays,
} from './proposals/design-fill';
export {
  type DesignLineCost,
  type DesignPriceNow,
  designMoneyOf,
} from './proposals/design-money';
export { designPartsOf, type PartItem } from './proposals/design-parts';
export { pipelineForecast } from './proposals/forecast';
export { unitsOfHomeBill } from './proposals/home-bill';
export { proposalMoney, tranchesTotal } from './proposals/money';
export { proposalNumberOf } from './proposals/number';
export { proposalEmi, proposalSavings, unitsOfBill } from './proposals/projections';
export {
  fieldSetEnvelopeOf,
  fieldSetOf,
  proposalDesignEnvelopeOf,
  proposalDesignOf,
  versionSnapshotEnvelopeOf,
  versionSnapshotOf,
} from './proposals/stored-envelope';
export {
  DEFAULT_EFFICIENCY_PERCENT,
  newDraftFieldSet,
  newDraftYearlyKwhPerKwp,
  paymentFromTemplate,
  templateFilledSteps,
  timelineFromTemplate,
} from './proposals/template-fill';
export { versionDiff } from './proposals/version-diff';
export { type DrawnDesign, drawnOf, drawnText } from './studio/design-drawn';
export { designJobOf } from './studio/design-job';
export {
  designChanges,
  type SignedDesign,
  type SignedSite,
  signedOf,
  signedText,
} from './studio/design-sign';
export { subsidyAmount } from './subsidy/amount';
export { inclusiveTaxBreakdown, taxBreakdown } from './tax/breakdown';
export { creditNoteNumber, fiscalYearOf, invoiceNumber } from './tax/fiscal-year';
export { invoiceTotals } from './tax/invoice-totals';
export { platformInvoice } from './tax/platform-invoice';
export { platformSaleTotal } from './tax/platform-sale';
