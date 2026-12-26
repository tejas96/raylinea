import { timingSafeEqual } from 'node:crypto';
import type { PrintKind } from '@raylinea/contracts/workflows';
import { keyedSecret } from './secrets';

/*
 * The grant the PDF's renderer reads one record with: a short-lived signature over what is printed,
 * its id and its own expiry, keyed on the api's token secret. A print page is public — a browser with
 * no session draws it — so the grant is what stands between an id, which is not a secret, and the
 * document. It names no person and outlives no render, and one for a proposal opens no paper.
 */

/** A render takes seconds; a grant that lasted longer would be a link someone could keep. */
const PRINT_GRANT_SECONDS = 300;

const MS_PER_SECOND = 1_000;

const signatureOf = (key: string, kind: PrintKind, id: string, expiresAt: number): string =>
  keyedSecret(key, `${kind}-print:${id}:${expiresAt}`);

/** A grant for one record, good from `now` for `PRINT_GRANT_SECONDS`. */
export function mintPrintGrant(key: string, kind: PrintKind, id: string, now: number): string {
  const expiresAt = Math.floor(now / MS_PER_SECOND) + PRINT_GRANT_SECONDS;
  return `${expiresAt}.${signatureOf(key, kind, id, expiresAt)}`;
}

/** Whether `grant` was minted for this record with this key and has not run out. */
export function printGrantHolds(
  key: string,
  kind: PrintKind,
  id: string,
  grant: string,
  now: number,
): boolean {
  const [expiry = '', signature = ''] = grant.split('.');
  const expiresAt = Number(expiry);
  if (!Number.isSafeInteger(expiresAt) || expiresAt * MS_PER_SECOND < now) return false;
  const expected = Buffer.from(signatureOf(key, kind, id, expiresAt));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
