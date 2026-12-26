/**
 * `pack.tax` and the rules that read it: the statutory-extra threshold rule and
 * the registration check. The one tax computation is the server's (`taxBreakdown`, on
 * `@raylinea/domain/server`). The India instance is `IN_TAX`.
 */
export type {
  InclusiveLine,
  MoneyScheme,
  PlaceOfSupply,
  TaxableLine,
  TaxBreakdown,
  TaxComponentAmount,
  TaxedLine,
} from './breakdown';
export { activeStatutoryExtras } from './extras';
export type { InvoiceTotals, StoredInvoiceLine } from './invoice-totals';
export type {
  AreaPlace,
  PlaceOfSupplyRule,
  PlatformSaleTax,
  PlatformSupplier,
  PurchaseKind,
  PurchaseRates,
  RegistrationPlace,
  StatutoryExtra,
  SystemSupplyRates,
  TaxComponentShare,
  TaxPack,
  TaxRegistrationType,
  TaxStrategy,
} from './pack';
export { IN_TAX, PURCHASE_KINDS, TAX_STRATEGIES } from './pack';
export { taxPackOf } from './pack-schema';
export type { PlatformInvoice, PlatformInvoiceLine } from './platform-invoice';
export {
  checkTaxRegistration,
  placeOfArea,
  placeOfRegistration,
  type TaxRegistrationCheck,
} from './registration';
