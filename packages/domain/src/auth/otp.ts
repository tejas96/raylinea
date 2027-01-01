/**
 * Phone-OTP protocol constants. They live HERE because domain is the bottom layer: the contract and
 * the screens import the one definition. A number's calling code and length are a MARKET fact, not a
 * protocol one: `pack.formats` (`format/pack.ts`).
 */
export const OTP_LENGTH = 6;
/** Seconds. Surfaced so client countdowns cannot disagree with the issuer. */
export const OTP_EXPIRY_SECONDS = 300;
