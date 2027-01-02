/** A run of words in a line: the first one, and the one behind the last. */
export interface Span {
  readonly from: number;
  readonly to: number;
}

export type Words = readonly string[];

/** The small words of a language that stand on either side of a day or a time. */
export interface SmallWords {
  readonly leads: ReadonlySet<string>;
  readonly trails: ReadonlySet<string>;
}

/** The small words on both sides go too, or the title ends in "on". */
export function widened(words: Words, { from, to }: Span, { leads, trails }: SmallWords): Span {
  let [start, end] = [from, to];
  while (start > 0 && leads.has(words[start - 1] ?? '')) start -= 1;
  while (end < words.length && trails.has(words[end] ?? '')) end += 1;
  return { from: start, to: end };
}

/** The place that most likely says when: the end, then the start, then the last one inside. */
export function likeliest<S extends Span>(all: readonly S[], length: number): S | null {
  const rank = ({ from, to }: Span) => (to === length ? 2 : Number(from === 0));
  return all.reduce<S | null>(
    (best, each) => (best === null || rank(each) >= rank(best) ? each : best),
    null,
  );
}

export const isAtEdge = (words: Words, { from, to }: Span) => from === 0 || to === words.length;

/** The patterns with a `*`, as tests of the word on either side of a day. */
export function besides(patterns: Words, plain: (word: string) => string) {
  const before = new Set<string>();
  const after = new Set<string>();
  for (const pattern of patterns) {
    const [left = '', right = ''] = pattern.split('*').map((each) => plain(each.trim()));
    if (left !== '') before.add(left);
    if (right !== '') after.add(right);
  }
  return (words: Words, { from, to }: Span): Span | null => {
    if (before.has(words[from - 1] ?? '')) return { from: from - 1, to };
    return after.has(words[to] ?? '') ? { from, to: to + 1 } : null;
  };
}
