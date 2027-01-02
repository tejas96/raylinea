/** No sign of it looks like another one: a person copies it from paper. */
const SIGNS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 20;
const GROUP = 4;
const LOOK_ALIKES: Readonly<Record<string, string>> = { O: '0', I: '1', L: '1' };

/** As many random bytes as a code is made of. */
export const RECOVERY_CODE_BYTES = LENGTH;
/** Longer than any way to write one down. */
export const RECOVERY_CODE_MAX = 60;

const inGroups = (signs: string) => signs.match(new RegExp(`.{${GROUP}}`, 'g'))?.join('-') ?? '';

/** `7K2M-...`: the code that opens an account once, when the password is lost. */
export function recoveryCodeOf(random: Uint8Array): string {
  const signs = [...random.slice(0, LENGTH)].map((byte) => SIGNS[byte % SIGNS.length]).join('');
  if (signs.length !== LENGTH) throw new Error('a recovery code needs more random bytes');
  return inGroups(signs);
}

/** The code as it was made, however somebody typed it, or `null` where it cannot be one. */
export function readRecoveryCode(typed: string): string | null {
  const signs = typed
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/[OIL]/g, (sign) => LOOK_ALIKES[sign] ?? sign);
  const isOne = signs.length === LENGTH && [...signs].every((sign) => SIGNS.includes(sign));
  return isOne ? inGroups(signs) : null;
}
