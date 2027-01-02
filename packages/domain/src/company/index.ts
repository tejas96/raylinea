/** The company's own settings: their limits, and the check of the name that confirms a deletion. */
export { provenFrom } from './log-time';
export type { CompanyPack, KeepTime, LogTime, PaperNumberRule, WithdrawalRule } from './pack';

export { type CompanyPaper, companyPaper, type PaperLine } from './paper';

export const COMPANY_NAME_MAX = 120;
export const COMPANY_ABOUT_MAX = 1_000;
export const DEVICE_LIMIT_MAX = 50;
/** What a company is offered. A number that was set another way stays. */
export const DEVICE_LIMITS = [1, 2, 3, 5, 10] as const;

export const LOG_DAYS_MIN = 90;
export const LOG_DAYS_MAX = 3_650;
export const LOG_DAYS_START = 730;
export const LOG_YEAR_DAYS = 365;
/** What a company is offered, in whole years. Lines that prove a paper stay longer by themselves (`provenFrom`). */
export const LOG_YEARS = [1, 2, 3, 5, 10] as const;

/** A colour as the picker writes it: `#1a73e8`. */
export const BRAND_COLOUR_PATTERN = '^#[0-9a-f]{6}$';

const plain = (text: string) =>
  text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');

/** Whether the name somebody typed to confirm is the company's. Case and spaces do not count. */
export function isTypedName(typed: string, name: string): boolean {
  return plain(typed) === plain(name);
}

const CHANNELS = [1, 3, 5] as const;
/** What the eye makes of red, green and blue (WCAG 2, relative luminance). */
const WEIGHTS = [0.2126, 0.7152, 0.0722] as const;
const HEX = 16;
const FULL = 255;

function luminanceOf(colour: string): number {
  const parts = CHANNELS.map((at) => Number.parseInt(colour.slice(at, at + 2), HEX) / FULL);
  const light = parts.map((part) =>
    part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4,
  );
  return light.reduce((sum, part, at) => sum + part * (WEIGHTS[at] ?? 0), 0);
}

/** What a mark on paper needs against the white to be seen by everybody. */
const SEEN_FROM = 3;

/** Whether a colour (`BRAND_COLOUR_PATTERN`) is too light for white paper. */
export function isPaleOnPaper(colour: string): boolean {
  return 1.05 / (luminanceOf(colour) + 0.05) < SEEN_FROM;
}
