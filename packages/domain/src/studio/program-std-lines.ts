/** How the input file of STAAD.Pro writes a line: plain letters, no longer than it reads, a list of numbers in runs. */

/** What the file says to the engineer in its first lines, in plain letters: STAAD.Pro reads no others. */
export interface StdWords {
  readonly title: string;
  readonly notes: readonly string[];
  /** Bars that nobody gave a section yet. */
  readonly noSection: (bars: number) => string;
}

/** A line of the file is no longer than this, and a list that goes on under it by two more. */
export const WIDE = 76;
export const plain = (text: string): string => text.replace(/[^ -~]/g, '').trim();
export const fixed = (value: number, digits: number): string =>
  String(Number(value.toFixed(digits)) || 0);
/** `1 TO 5 7 9 TO 12`, over as many lines as it needs, with what is said after it on the last. */
export function listed(numbers: readonly number[], after: string, before = ''): readonly string[] {
  const runs: [number, number][] = [];
  for (const each of [...numbers].sort((a, b) => a - b)) {
    const run = runs.at(-1);
    if (run !== undefined && each === run[1] + 1) run[1] = each;
    else runs.push([each, each]);
  }
  const words = [
    ...(before === '' ? [] : [before]),
    ...runs.map(([from, to]) => {
      if (from === to) return String(from);
      return to === from + 1 ? `${from} ${to}` : `${from} TO ${to}`;
    }),
    ...(after === '' ? [] : [after]),
  ];
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (line !== '' && line.length + 1 + word.length > WIDE) {
      lines.push(`${line} -`);
      line = word;
    } else line = line === '' ? word : `${line} ${word}`;
  }
  return [...lines, line];
}

/** A note over as many lines as it needs. */
export function noted(text: string): readonly string[] {
  const lines: string[] = [];
  for (const word of plain(text).split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= WIDE)
      lines[lines.length - 1] += ` ${word}`;
    else lines.push(`* ${word}`);
  }
  return lines;
}
