/** The zero of each digit set a keyboard can type; its nine others follow it. */
const ZEROS = [
  0x0660, 0x06f0, 0x07c0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66,
  0x0de6, 0x0e50, 0x0ed0, 0x0f20, 0x1040, 0x1090, 0x17e0, 0x1810, 0x1946, 0x19d0, 0x1a80, 0x1a90,
  0x1b50, 0x1bb0, 0x1c40, 0x1c50, 0xa620, 0xa8d0, 0xa900, 0xa9d0, 0xa9f0, 0xaa50, 0xabf0, 0xff10,
  0x104a0, 0x11066, 0x11136, 0x1e950,
];
const rangeOf = (zero: number) => `${String.fromCodePoint(zero)}-${String.fromCodePoint(zero + 9)}`;
const DIGIT = new RegExp(`[${ZEROS.map(rangeOf).join('')}]`, 'gu');

function westernDigit(digit: string): string {
  const code = digit.codePointAt(0) ?? 0;
  const zero = ZEROS.find((each) => code >= each && code <= each + 9) ?? code;
  return String(code - zero);
}

/**
 * The digits of every script as Western ones, `१२.५` as `12.5`, and the two marks that stand between
 * Arabic digits as a point and a comma; every other character as it was typed.
 */
export function westernDigits(text: string): string {
  return text.replace(DIGIT, westernDigit).replaceAll('\u066b', '.').replaceAll('\u066c', ',');
}

/**
 * A comma that is the decimal mark: before one or two digits (`4,5`), or after no whole part at all
 * (`,5`, `0,125`), where it can group nothing. Three digits after a whole part are thousands.
 */
const DECIMAL_COMMA = /(?<![\d.,])(0*),(\d+)(?![\d.,])|(?<![.,\d])(\d+),(\d{1,2})(?![\d.,])/g;

/** Each decimal comma of a text as a point; a comma that groups thousands stays. */
export function decimalPoints(text: string): string {
  return text.replace(
    DECIMAL_COMMA,
    (_all, none?: string, after?: string, whole?: string, part?: string) =>
      after === undefined ? `${whole}.${part}` : `${none || '0'}.${after}`,
  );
}

/** The text in its plain compatibility form with its digits in ASCII, so `१३२००` reads as `13200`. */
export function asciiDigits(text: string): string {
  return westernDigits(text.normalize('NFKC'));
}
