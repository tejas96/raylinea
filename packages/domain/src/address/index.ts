/** `pack.address`: the form, its check and the printed lines. */
export { addressFromMap, type MapPlace } from './from-map';
export type { AddressPack, AddressPart, Region } from './pack';
export {
  type Address,
  type AddressProblem,
  addressIn,
  addressLines,
  addressProblems,
  missingAddressParts,
  placeOf,
  placeTextOf,
} from './rules';
