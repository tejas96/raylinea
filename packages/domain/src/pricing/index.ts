/**
 * `pack.price-book` and the reads of it. The India instance is `IN_PRICE_BOOK`,
 * authored in `india.ts` so the framework half carries no currency
 * and no number.
 *
 * The billing lifecycle, the usage ledger and the entitlement gates are billing's; the pricing-page
 * copy is `i18n`'s. This supplies the numbers all of them run on, and nothing else defines one.
 */
export { isSellable, listedPrice, tierRow, trialCapacity } from './book';
export { COGS_MARKUP_FLOOR } from './cogs';
export { IN_PRICE_BOOK } from './india';
export type {
  AnchoredPrice,
  Benchmark,
  BenchmarkRung,
  ChannelRate,
  ChannelRates,
  ListedPrice,
  MeterOverage,
  NoOverage,
  PriceBookPack,
  TierBookRow,
  TierPrice,
  TrialCaps,
  UnitRate,
  WorstCaseCogs,
} from './pack';
export { againstOptionsOf, type PlanPair, planPairOf } from './plan-pair';
export type {
  PublicBenchmarkSource,
  PublicComparison,
  PublicPlan,
  PublicPrice,
  PublicPricing,
  PublicRate,
  PublicTrial,
} from './public-pricing';
export { publicPricing } from './public-pricing';
