/** A customer: who it is, by what somebody is known already, the names on the papers, the papers, the yes and the stop. */
export {
  CONSENT_PURPOSES,
  CONSENT_STATES,
  CONSENT_WAYS,
  type ConsentPurpose,
  type ConsentState,
  type ConsentView,
  type ConsentWay,
  type ConsentWord,
  channelsOf,
  consentOf,
  openChannels,
  wantsSilence,
} from './consent';
export { addressKeyOf, DOUBLE_REASONS, type DoubleReason, emailKeyOf } from './doubles';
export {
  CONTACT_ROLE_MAX,
  CUSTOMER_EMAIL_MAX,
  CUSTOMER_NAME_MAX,
  CUSTOMER_TYPES,
  type CustomerType,
  type GeoPoint,
  PIN_KINDS,
  type PinKind,
  ROOF_TYPES,
  type RoofType,
  readPoint,
} from './kinds';
export {
  checkNames,
  type NamePiece,
  type NameState,
  type NamesCheck,
  namePieces,
  type PaperName,
} from './names';
export {
  COMMON_PAPERS,
  PAPER_FILES_MAX,
  PAPER_LINK_LIFE_MS,
  PAPER_STATES,
  type PaperKind,
  type PaperState,
  paperKindsOf,
  paperStateOf,
} from './papers';
