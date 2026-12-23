import type { TaxRegistration } from '../commerce/effective-settings';
import type { PackLabel } from '../format/languages';
import type { TaxPack } from './pack';

/**
 * Why a registration was not accepted: a type the tenant's market never declared, or
 * a value that does not read as one — with the market's own description of the format, so the
 * refusal explains and the module never names one market's tax id.
 */
export type TaxRegistrationCheck =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'unknown_type' }
  | { readonly ok: false; readonly reason: 'malformed'; readonly format: PackLabel };

/**
 * The live check a registration field runs and the save runs again: the
 * FORMAT only — the check character is the registry's to verify, and the surface says so. Never
 * a hard wall: a caller that hears `malformed` explains and keeps skip available.
 */
export function checkTaxRegistration(
  pack: TaxPack,
  registrationType: string,
  value: string,
): TaxRegistrationCheck {
  const declared = pack.registrationTypes.find((type) => type.type === registrationType);
  if (declared === undefined) return { ok: false, reason: 'unknown_type' };
  if (!new RegExp(declared.pattern).test(value)) {
    return { ok: false, reason: 'malformed', format: declared.format };
  }
  return { ok: true };
}

/**
 * The place a registration names, read where its type says: a GSTIN's state code. `null`
 * for a type the scheme never declared, or one whose value names no place.
 */
export function placeOfRegistration(pack: TaxPack, registration: TaxRegistration): string | null {
  const declared = pack.registrationTypes.find(
    (type) => type.type === registration.registrationType,
  );
  if (declared?.placeAt == null) return null;
  const { start, length } = declared.placeAt;
  return registration.value.slice(start, start + length);
}

/**
 * The place the scheme knows an administrative area by: a customer's region as the
 * place-of-supply rule compares it. `null` for an area the scheme names no place for — the caller
 * then has no recipient place, and says so rather than guessing one.
 */
export function placeOfArea(pack: TaxPack, area: string): string | null {
  return pack.placeOfSupply.placeByArea.find((declared) => declared.area === area)?.place ?? null;
}
