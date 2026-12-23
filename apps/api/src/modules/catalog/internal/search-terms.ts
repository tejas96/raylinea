import { prefixQueryOf } from '../../../common/db/prefix-query';

/** A run of letters and digits, with the dots and hyphens a model has inside it: `SG8.0RT-P2`. */
const WORD = /[\p{L}\p{M}\p{N}]+(?:[.-][\p{L}\p{M}\p{N}]+)*/gu;

/**
 * A search text as per-word prefix terms for `to_tsquery('simple', …)` (`M01-38`, decision 2):
 * "waa 55" finds "Waaree WS-550", and "NP-1" finds "NP-1". Only letters and digits pass —
 * every other character is `to_tsquery` syntax, and a stray `&` or `:` would be a query error, not
 * a search — so a hyphen splits a model into words, as the document's parser splits it. That parser
 * keeps a word with a dot whole (`SG8.0RT-P2`, `4.8`), so such a word is looked for whole as well,
 * quoted. Null when no word is left: the list is then not filtered by text at all.
 */
export function prefixTermsOf(text: string | undefined): string | null {
  const words = (text?.toLowerCase().match(WORD) ?? []).map((word) => {
    const parts = prefixQueryOf(word.split(/[.-]/));
    return word.includes('.') ? `((${parts}) | '${word}':*)` : parts;
  });
  return words.length === 0 ? null : words.join(' & ');
}
