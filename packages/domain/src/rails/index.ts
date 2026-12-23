/**
 * `pack.payment-rails` and the rules that read it: which rail collects a subscription,
 * whether a debit fits the rail carrying it, and what a tenant may record a collection as. The
 * India instance is `IN_PAYMENT_RAILS`.
 *
 * The billing lifecycle is billing's and the payment ledger is payments'; neither is here. This
 * package supplies the market facts both of them run on.
 */
export { collectionRoute, fitsPerDebitCap, mandateType } from './ladder';
export { availablePaymentModes, paymentMode } from './modes';
export type {
  BillingCycle,
  CollectionKind,
  CollectionRoute,
  InvoiceRoute,
  LocalisationConstraint,
  MandateRoute,
  MandateType,
  NoLocalisationConstraint,
  PaymentMode,
  PaymentRailsPack,
  RailCapability,
  TierBand,
} from './pack';
export {
  BILLING_CYCLES,
  COLLECTION_KINDS,
  IN_PAYMENT_RAILS,
  RAIL_CAPABILITIES,
  TIER_BANDS,
} from './pack';
