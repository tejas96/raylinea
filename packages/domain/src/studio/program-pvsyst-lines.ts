import { MM_PER_M } from '../format/measurement';

/** The text form of PVsyst's own files: a block in a block, each line `name=value`, and Windows ends. */

export type PvsystLine = readonly [name: string, value: string | number | null];

const INDENT = '  ';

/** A name as the file takes it: one line, with nothing that ends a value. */
const plain = (value: string | number): string => String(value).replace(/\s+/g, ' ').trim();

/** A size of a datasheet, as the file has it. */
export const pvsystMetres = (mm: number | null | undefined): string | null =>
  mm == null ? null : (mm / MM_PER_M).toFixed(3);

/** Lines with a value that is known; the others are left out, and PVsyst says that it does not know them. */
export const pvsystLines = (lines: readonly PvsystLine[]): readonly string[] =>
  lines.flatMap(([name, value]) => (value === null ? [] : [`${name}=${plain(value)}`]));

export const pvsystBlock = (
  open: string,
  inside: readonly string[],
  end: string,
): readonly string[] => [open, ...inside.map((line) => `${INDENT}${line}`), end];

/** What PVsyst lists a panel or an inverter by. */
export const pvsystCommercial = (lines: readonly PvsystLine[]): readonly string[] =>
  pvsystBlock(
    'PVObject_Commercial=pvCommercial',
    pvsystLines([['Flags', '$0041'], ...lines]),
    'End of PVObject pvCommercial',
  );

/** The first mark tells PVsyst that the names are in Unicode. */
export const pvsystText = (lines: readonly string[]): string => `\uFEFF${lines.join('\r\n')}\r\n`;
