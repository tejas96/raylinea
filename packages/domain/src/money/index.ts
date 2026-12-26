/**
 * Market-generic money: an amount is a whole number of the document currency's minor
 * unit, a rate is whole basis points, and money rounds only where this slice rounds it.
 */
export {
  type BasisPoints,
  basisPoints,
  basisPointsOfShare,
  basisPointsToPercent,
  PERCENT_DECIMALS,
  percentToBasisPoints,
  percentWireOf,
  type Share,
  shareOfBasisPoints,
  shareTextOf,
} from './basis-points';
export type {
  EquationSign,
  PayableLine,
  PayableReconcileSpec,
  PayableReconciliation,
  PayableSpec,
  ResolvedPayable,
  ResolvedPayableLine,
} from './equation';
export {
  AMOUNT_TOO_LARGE,
  AMOUNT_WHOLE_DIGITS_MAX,
  amountFitsWire,
  type MinorUnits,
  minorUnits,
  minorUnitsOfDecimal,
  PRICE_WHOLE_DIGITS_MAX,
} from './minor-units';
export type { CyclePrice, PartCycle } from './part-cycle';
