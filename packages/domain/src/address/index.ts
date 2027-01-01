/** `pack.address`: the form, its check and the printed lines. */
export type { AddressPack, AddressPart, Region } from './pack';
export {
  type Address,
  type AddressProblem,
  addressIn,
  addressLines,
  addressProblems,
  missingAddressParts,
} from './rules';
