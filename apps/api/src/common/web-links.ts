import type { NoticePage } from '@raylinea/domain';
import { ENV } from '../config/env';

/** The pages of the web app that a mail leads to. */
type LinkedPage =
  | ('tasks' | 'leads' | 'customers')
  | ('settings/team' | 'settings/company')
  | NoticePage;
/** The pages that somebody opens with nothing but a link. */
type SecretPage = 'invite' | 'reset' | 'papers';

/** An address of the web app. An id goes in as the last part, a secret never: see `secretLink`. */
export function webLink(page: LinkedPage, last?: string): string {
  return [ENV.WEB_ORIGIN, page, ...(last === undefined ? [] : [encodeURIComponent(last)])].join(
    '/',
  );
}

/** The same for a page that somebody wrote about, by its address in the app. */
export const appLink = (path: string): string => `${ENV.WEB_ORIGIN}${path}`;

/**
 * **The one way to write a secret into an address.** It stands behind the `#`, which a browser sends to no
 * server and puts in no `Referer`, so no log anywhere holds it. The page reads it there and sends it in a
 * body.
 */
export const secretLink = (page: SecretPage, secret: string): string =>
  `${ENV.WEB_ORIGIN}/${page}#${encodeURIComponent(secret)}`;
