import { ENV } from '../config/env';

/** The pages of the web app that a mail or a copied text leads to. */
type LinkedPage = 'invite' | 'reset' | 'tasks' | 'settings';

/** An address of the web app. A secret goes in as the last part. */
export function webLink(page: LinkedPage, last?: string): string {
  return [ENV.WEB_ORIGIN, page, ...(last === undefined ? [] : [encodeURIComponent(last)])].join(
    '/',
  );
}
