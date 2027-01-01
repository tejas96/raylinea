/** The sums behind a number's last signs. Each takes the number in capitals, without spaces. */

const SIGNS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const digitsIn = (text: string): number[] => (text.match(/\d/g) ?? []).map(Number);
const sumOf = (values: readonly number[]): number => values.reduce((sum, each) => sum + each, 0);

/** GSTIN: each sign's value times 1, 2, 1, 2 …, its quotient and rest by 36 added up. */
function gstin(value: string): boolean {
  const signs = [...value].map((sign) => SIGNS.indexOf(sign));
  const last = signs.at(-1);
  const sum = sumOf(
    signs.slice(0, -1).map((sign, index) => {
      const product = sign * ((index % 2) + 1);
      return Math.floor(product / 36) + (product % 36);
    }),
  );
  return last === (36 - (sum % 36)) % 36;
}

/** ISO 7064 mod 11,10 over the digits alone: a VAT number, a tax id of a person. */
function mod11And10(value: string): boolean {
  const digits = digitsIn(value);
  const last = digits.pop();
  const product = digits.reduce((before, digit) => {
    const sum = (digit + before) % 10 || 10;
    return (2 * sum) % 11;
  }, 10);
  return last === (11 - product) % 10;
}

/** The same over the first nine digits, for a number with a part behind it that no sum covers. */
function mod11And10Head(value: string): boolean {
  return mod11And10(digitsIn(value).slice(0, 9).join(''));
}

/** IBAN: the first four signs at the end, letters as 10 to 35, and the rest by 97 is one. */
function iban(value: string): boolean {
  const moved = `${value.slice(4)}${value.slice(0, 4)}`;
  const digits = [...moved].map((sign) => SIGNS.indexOf(sign)).join('');
  return [...digits].reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0) === 1;
}

/** The routing number of a bank in the United States: weights 3, 7 and 1. */
function routingNumber(value: string): boolean {
  const weights = [3, 7, 1];
  return sumOf(digitsIn(value).map((digit, at) => digit * (weights[at % 3] ?? 0))) % 10 === 0;
}

const DIHEDRAL = [
  '0123456789',
  '1234067895',
  '2340178956',
  '3401289567',
  '4012395678',
  '5987604321',
  '6598710432',
  '7659821043',
  '8765932104',
  '9876543210',
];
const PERMUTED = [
  '0123456789',
  '1576283094',
  '5803796142',
  '8916043527',
  '9453126870',
  '4286573901',
  '2793806415',
  '7046913258',
];
const digitAt = (table: readonly string[], row: number, column: number) =>
  Number(table[row]?.[column]);

/** Verhoeff, as in the number of an Aadhaar. */
function verhoeff(value: string): boolean {
  const rest = digitsIn(value)
    .reverse()
    .reduce((sum, digit, at) => digitAt(DIHEDRAL, sum, digitAt(PERMUTED, at % 8, digit)), 0);
  return rest === 0;
}

const RULES = {
  none: () => true,
  gstin,
  mod11And10,
  mod11And10Head,
  iban,
  routingNumber,
  verhoeff,
} as const satisfies Readonly<Record<string, (value: string) => boolean>>;

/** A pack names a sum; only code can hold one. */
export type CheckRule = keyof typeof RULES;
export const CHECK_RULES = Object.keys(RULES) as readonly CheckRule[];

export function passesCheck(rule: CheckRule, value: string): boolean {
  return RULES[rule](value);
}
