import { westernDigits } from '../format/digits';

/**
 * The comparable form of a spreadsheet's text, shared by every import: the
 * column guess every device may show and the cell readers the server runs.
 */

/** The text in its plain compatibility form with its digits in ASCII, so `१३२००` reads as `13200`. */
export function asciiDigits(text: string): string {
  return westernDigits(text.normalize('NFKC'));
}

/**
 * The comparable form of a cell or a header: ASCII digits, lower case, anything in brackets
 * dropped (a header's unit), and every run of non-letters one space. Letters include the combining
 * marks Devanagari is written with, so a Hindi word survives whole.
 */
export function importTextKey(text: string): string {
  return asciiDigits(text)
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
}

/** A cell with nothing in it is absent, never a zero. */
export function isBlank(cell: string | undefined): cell is undefined {
  return cell === undefined || cell.trim() === '';
}
