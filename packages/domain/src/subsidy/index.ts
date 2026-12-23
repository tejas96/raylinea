/**
 * `pack.subsidy` and the rules that read it: what the subsidy path demands of
 * components, and when the claim stage is skippable. The incentive computation is the server's
 * (`subsidyAmount`, on `@raylinea/domain/server`). The India instance
 * is `IN_SUBSIDY`.
 */
export type { SubsidyDeal } from './amount';
export type {
  CapacitySlab,
  IncentiveReceiver,
  IncentiveStage,
  NoSubsidy,
  RegionalTopUp,
  SubsidyEligibility,
  SubsidyModel,
  SubsidyPack,
} from './pack';
export { IN_SUBSIDY, INCENTIVE_RECEIVERS } from './pack';
export { subsidyPackOf } from './pack-schema';
export type { IncentiveOffer, IncentiveProject } from './path';
export {
  incentiveCapKw,
  isIncentiveOffered,
  isIncentiveStageSkippable,
  isSubsidyAvailable,
  requiredSubsidySchemes,
  unmetSubsidySchemes,
  unmetSubsidySchemesOf,
} from './path';
