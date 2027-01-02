import { asciiDigits } from '../format/digits';
import type { FormatPack } from '../format/pack';
import { phoneE164Of } from '../format/phone';

/** One way to name an account at the door. */
export interface Login {
  readonly kind: 'email' | 'phone';
  /** As it is stored: an address in small letters, or an E.164 number. */
  readonly value: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EMAIL_MAX = 254;
const PHONE_E164 = /^\+[1-9]\d{6,14}$/;

/** An address as it is stored and compared, or `null` for a text that is none. */
export function emailOf(typed: string): string | null {
  const email = typed.normalize('NFKC').trim().toLowerCase();
  return email.length <= EMAIL_MAX && EMAIL.test(email) ? email : null;
}

/**
 * What a person typed in the one field of the door. A number without its country's code is read with
 * the market the page shows; without one, only a number with `+` or `00` is a number.
 */
export function loginOf(typed: string, formats: FormatPack | null): Login | null {
  if (typed.includes('@')) {
    const email = emailOf(typed);
    return email === null ? null : { kind: 'email', value: email };
  }
  const phone = formats === null ? internationalOf(typed) : phoneE164Of(formats, typed);
  return phone === null ? null : { kind: 'phone', value: phone };
}

function internationalOf(typed: string): string | null {
  const plain = asciiDigits(typed)
    .replace(/[\s().-]/g, '')
    .replace(/^00/, '+');
  return PHONE_E164.test(plain) ? plain : null;
}
