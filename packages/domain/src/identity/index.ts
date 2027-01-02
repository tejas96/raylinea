/** `pack.identity`, and the check of any number that an office gave. */
export { CHECK_RULES, type CheckRule } from './check-digits';
export {
  type NumberBook,
  type NumberDoubt,
  type NumberedFirm,
  type NumberHolder,
  numberDoubts,
  type ToldByNumbers,
  toldByNumbers,
} from './linked-numbers';
export {
  checkOfficialNumber,
  hiddenNumber,
  isSecretNumber,
  type NumberCheck,
} from './number-check';
export {
  type IdentityPack,
  type IncentiveChecks,
  type KeptCopy,
  type KeptNumber,
  type NumberHolders,
  type NumberTell,
  type OfficialNumber,
  type PersonalPaper,
  PLAIN_NUMBER,
  type PrintedOn,
  type RegistrationKind,
  TELLS_REGION,
} from './pack';
export {
  checkRegistration,
  isRegistrationOver,
  REGISTRATION_NOTICE_DAYS,
  type Registration,
  type RegistrationProblem,
} from './registration';
