const DEVANAGARI_ZERO = 0x0966;

/** Devanagari digits as Western ones, `१२.५` as `12.5`; every other character as it was typed. */
export function westernDigits(text: string): string {
  return text.replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - DEVANAGARI_ZERO));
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
