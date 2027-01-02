import { callingCodeOf, inThrees } from './calling-codes';
import { asciiDigits } from './digits';
import type { FormatPack, PhoneFormats } from './pack';

/**
 * Phone DISPLAY, from the market's spec, and the one reading of a typed or imported number
 * into the E.164 it is stored as. Storage and transport are always E.164
 * (`packages/contracts` `phoneE164Schema`); nothing here words a refusal — that is the caller's.
 *
 * The grouping is the PACK's, never a fixed 5+5.
 */

const NON_DIGIT = /\D/g;

/**
 * Splits a national number into the market's groups, each after its own mark, or its area code from the
 * rest. Digits beyond the declared groups stay in the last one, so a number longer than the market
 * expects renders whole and wrong rather than short and plausible.
 */
function groupNationalNumber(digits: string, phone: PhoneFormats): string {
  const { nsnGroups, nsnMarks, areaCode } = phone;
  const area = areaCode === null ? undefined : new RegExp(`^(?:${areaCode})`).exec(digits)?.[0];
  if (area !== undefined) return `${area} ${digits.slice(area.length)}`.trimEnd();
  if (nsnGroups.length === 0) return digits;
  let written = '';
  let at = 0;
  for (const [index, size] of nsnGroups.entries()) {
    if (at >= digits.length) break;
    const isLast = index === nsnGroups.length - 1;
    written += nsnMarks[index] ?? (index === 0 ? '' : ' ');
    written += digits.slice(at, isLast ? undefined : at + size);
    at += size;
  }
  return written;
}

/**
 * The national number, digits only — `+91 98450 27746` → `9845027746`. THIS MARKET's calling code
 * is stripped where the value carries it, and a value without one is already national.
 *
 * One derivation, so a display and a check can never disagree about where the code ends.
 */
function nationalNumber(pack: FormatPack, value: string): string {
  const raw = value.trim();
  const digits = raw.replace(NON_DIGIT, '');
  const code = pack.phone.dialCode.replace(NON_DIGIT, '');
  // Only a `+` says a code is there: a national number may begin with the code's digits (`91…`).
  const carriesCode = raw.startsWith('+') && code.length > 0 && digits.startsWith(code);
  return carriesCode ? digits.slice(code.length) : digits;
}

/** The general pack has no code of its own until a company names its country. */
const hasOwnCode = (digits: string, own: string) => own !== '' && digits.startsWith(own);

/** The code of another country that a stored number begins with; `null` for a number of this market. */
function foreignCodeOf(pack: FormatPack, value: string): string | null {
  const digits = value.replace(NON_DIGIT, '');
  const own = pack.phone.dialCode.replace(NON_DIGIT, '');
  if (!value.trim().startsWith('+') || hasOwnCode(digits, own)) return null;
  return callingCodeOf(digits);
}

/**
 * What a phone box shows before its digits: the market's own code, the code of the country that the number
 * is from, or nothing while that one is still being typed.
 */
export function phoneBoxCode(pack: FormatPack, value: string): string | null {
  const foreign = foreignCodeOf(pack, value);
  if (foreign !== null) return `+${foreign}`;
  const digits = value.replace(NON_DIGIT, '');
  const own = pack.phone.dialCode.replace(NON_DIGIT, '');
  const isOpen = value.trim().startsWith('+') && !hasOwnCode(digits, own);
  return isOpen || own === '' ? null : pack.phone.dialCode;
}

/**
 * What a phone box sends for what was typed beside the code it shows: E.164, or `''` when nothing is
 * typed. A number written whole reads as the stored number does (`phoneE164Of`), so a bare `91…`
 * loses its code; a number not yet whole is sent as typed, so the field can say what is wrong.
 */
export function phoneFieldE164Of(pack: FormatPack, typed: string, before = ''): string {
  const foreign = foreignCodeOf(pack, before);
  if (foreign !== null && !typed.trim().startsWith('+')) {
    const rest = asciiDigits(typed).replace(NON_DIGIT, '');
    return rest === '' ? '' : `+${foreign}${rest}`;
  }
  const whole = phoneE164Of(pack, typed);
  if (whole !== null) return whole;
  const digits = asciiDigits(typed).replace(NON_DIGIT, '');
  const code = pack.phone.dialCode.replace(NON_DIGIT, '');
  /* Another country's number, or this one's code half typed: nothing may be put before it. */
  if (typed.trim().startsWith('+') && !hasOwnCode(digits, code)) return `+${digits}`;
  const entered = nationalNumber(pack, asciiDigits(typed));
  return entered.length === 0 ? '' : `${pack.phone.dialCode}${entered}`;
}

export interface PhoneOptions {
  /**
   * Render the national number alone — `98450 27746` — for a field that shows its dial code as
   * an adornment. THIS MARKET's calling code is stripped first if the value carries one: a
   * stored E.164 number grouped whole reads `91984 5027746` beside a `+91` label, which is a
   * different number.
   */
  readonly nationalOnly?: boolean;
}

/**
 * `+919845027746` → `+91 98450 27746`.
 *
 * **A number from another country keeps its own code, and its digits stand in threes.** This pack knows
 * India's grouping and nothing else, so applying 5+5 to a US number renders `14155 551234` — unreadable,
 * and it looks like an Indian number that lost a digit. Relabelling it `+91` would be worse.
 */
export function formatPhone(pack: FormatPack, value: string, options?: PhoneOptions): string {
  const raw = value.trim();
  const digits = raw.replace(NON_DIGIT, '');
  const national = nationalNumber(pack, raw);
  const carriesCode = national.length !== digits.length;
  if (raw.startsWith('+') && !carriesCode) {
    const foreign = foreignCodeOf(pack, raw);
    if (foreign === null) return raw;
    const rest = inThrees(digits.slice(foreign.length));
    return options?.nationalOnly === true ? rest : `+${foreign} ${rest}`.trimEnd();
  }
  if (options?.nationalOnly === true) return groupNationalNumber(national, pack.phone);
  if (carriesCode) {
    return `${pack.phone.dialCode} ${groupNationalNumber(national, pack.phone)}`;
  }
  return groupNationalNumber(digits, pack.phone);
}

/** The shape `phoneE164Schema` holds after its `+`: a non-zero first digit, seven to fifteen in all. */
const INTERNATIONAL_DIGITS = /^[1-9]\d{6,14}$/;

/**
 * The digits of a number written for international dialling — after its `+`, or after the `00`
 * that stands for one — or `null` for a number written the national way.
 */
export function internationalDigitsOf(typed: string): string | null {
  const digits = typed.replace(NON_DIGIT, '');
  if (typed.trim().startsWith('+')) return digits;
  return digits.startsWith('00') ? digits.slice(2) : null;
}

/**
 * Without what is dialled before a number inside the country. Where that is nothing, a zero in front is a
 * digit of the number, as in Rome.
 */
function withoutTrunk(digits: string, { trunkPrefix, nsnLength }: PhoneFormats): string {
  if (trunkPrefix === '0') return digits.replace(/^0+/, '');
  const hasTrunk =
    trunkPrefix !== '' && digits.length > nsnLength && digits.startsWith(trunkPrefix);
  return hasTrunk ? digits.slice(trunkPrefix.length) : digits;
}

/**
 * The national number in digits written the national way: without the zeros dialled before it, and without
 * the market's own calling code where the digits are too many for a national number (`91 98450 27746`).
 */
function nationalDigitsOf(digits: string, phone: PhoneFormats): string {
  const code = phone.dialCode.replace(NON_DIGIT, '');
  const bare = withoutTrunk(digits, phone);
  const hasCode = bare.length > phone.nsnLength && bare.startsWith(code);
  return hasCode ? withoutTrunk(bare.slice(code.length), phone) : bare;
}

function isNational(digits: string, { nsnMin, nsnMax, pattern }: PhoneFormats): boolean {
  if (digits.length < nsnMin || digits.length > nsnMax) return false;
  return pattern === null || new RegExp(pattern).test(digits);
}

/**
 * The E.164 a number is stored and matched as (identity survives any formatting habit and
 * any import) — every way one number is written gives one string: `98450 27746`, `098450-27746`,
 * `+91 (0) 98450 27746`, `0091 9845027746` and `९८४५० २७७४६` all read `+919845027746`. A number
 * written with `+` or `00` and another market's code is kept whole when it has an international
 * number's shape. `null` when the text is not a number this market can store: too few digits, too
 * many, or none that the market gives out.
 */
export function phoneE164Of(pack: FormatPack, raw: string): string | null {
  const { phone } = pack;
  const typed = asciiDigits(raw);
  const code = phone.dialCode.replace(NON_DIGIT, '');
  const international = internationalDigitsOf(typed);
  if (international !== null && !hasOwnCode(international, code)) {
    return INTERNATIONAL_DIGITS.test(international) ? `+${international}` : null;
  }
  if (code === '') return null;
  /* `+91 (0) 98450 27746`: the trunk zero some write after the code is no digit of the number. */
  const national =
    international === null
      ? nationalDigitsOf(typed.replace(NON_DIGIT, ''), phone)
      : withoutTrunk(international.slice(code.length), phone);
  return isNational(national, phone) ? `${phone.dialCode}${national}` : null;
}

/** Whether a stored number can be one: of this market's shape, or of another country. */
export function isPhone(pack: FormatPack, e164: string): boolean {
  return phoneE164Of(pack, e164) === e164;
}

/** Whether a stored number of this market takes a text; `null` where that cannot be told from it. */
export function isMobile(pack: FormatPack, e164: string): boolean | null {
  const { dialCode, mobile } = pack.phone;
  if (mobile === null || !e164.startsWith(dialCode)) return null;
  return new RegExp(mobile).test(e164.slice(dialCode.length));
}
