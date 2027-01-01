/** The company's own settings: their limits, and the check of the name that confirms a deletion. */
export type { CompanyPack, KeepTime, PaperNumberRule, WithdrawalRule } from './pack';

export const COMPANY_NAME_MAX = 120;
export const COMPANY_ABOUT_MAX = 1_000;
export const DEVICE_LIMIT_MAX = 50;

export const LOG_DAYS_MIN = 90;
export const LOG_DAYS_MAX = 3_650;
export const LOG_DAYS_START = 730;

/** A colour as the picker writes it: `#1a73e8`. */
export const BRAND_COLOUR_PATTERN = '^#[0-9a-f]{6}$';

const plain = (text: string) =>
  text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');

/** Whether the name somebody typed to confirm is the company's. Case and spaces do not count. */
export function isTypedName(typed: string, name: string): boolean {
  return plain(typed) === plain(name);
}
