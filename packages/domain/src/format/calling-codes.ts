/**
 * Where the calling code of an international number ends. One and two digits are listed, every other code
 * has three: ITU-T E.164, list of assigned country codes.
 */
const ONE_DIGIT = ['1', '7'];
const TWO_DIGITS = [
  ...['20', '27', '30', '31', '32', '33', '34', '36', '39', '40', '41', '43', '44', '45', '46'],
  ...['47', '48', '49', '51', '52', '53', '54', '55', '56', '57', '58', '60', '61', '62', '63'],
  ...['64', '65', '66', '81', '82', '84', '86', '90', '91', '92', '93', '94', '95', '98'],
];
const THREE_DIGITS = 3;

/** The calling code that the digits begin with; `null` while too few of them are typed to tell. */
export function callingCodeOf(digits: string): string | null {
  const short = [...ONE_DIGIT, ...TWO_DIGITS].find((code) => digits.startsWith(code));
  if (short !== undefined) return short;
  return digits.length < THREE_DIGITS ? null : digits.slice(0, THREE_DIGITS);
}

const GROUP = 3;

/** Digits in threes, the last group up to four: read well in any country, and like none in particular. */
export function inThrees(digits: string): string {
  const groups: string[] = [];
  let at = 0;
  while (digits.length - at > GROUP + 1) {
    groups.push(digits.slice(at, at + GROUP));
    at += GROUP;
  }
  return [...groups, digits.slice(at)].join(' ').trim();
}
