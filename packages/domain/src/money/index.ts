/**
 * Market-generic money: an amount is a whole number of the document currency's minor
 * unit, a rate is whole basis points, and money rounds only where this slice rounds it.
 */
export {
  type BasisPoints,
  basisPoints,
  basisPointsOfShare,
  basisPointsToPercent,
  percentToBasisPoints,
  percentWireOf,
  type Share,
  shareOfBasisPoints,
  shareTextOf,
} from './basis-points';

export {
  AMOUNT_WHOLE_DIGITS_MAX,
  amountFitsWire,
  type MinorUnits,
  minorUnits,
  minorUnitsOfDecimal,
} from './minor-units';
