import { readFrameOrigins } from '@raylinea/data/server';
import { API_URL } from './env';

/** How long an answer is used again: a new product may show the studio after this. */
const KEPT_MS = 60_000;
/** How long after a failed read the next one waits, so a server that hangs does not hold up each page. */
const RETRY_MS = 5_000;

let kept: { readonly origins: readonly string[]; readonly until: number } = {
  origins: [],
  until: 0,
};

/**
 * The websites that may show a page of the studio. A server that does not answer leaves the last
 * list in place; before the first answer, no website may.
 */
export async function frameOrigins(): Promise<readonly string[]> {
  if (Date.now() < kept.until) return kept.origins;
  try {
    kept = { origins: await readFrameOrigins(API_URL), until: Date.now() + KEPT_MS };
  } catch (error) {
    console.error('The studio could not read which websites may show it.', error);
    kept = { origins: kept.origins, until: Date.now() + RETRY_MS };
  }
  return kept.origins;
}
