import { readCustomerPage } from '@raylinea/data/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { CustomerPageScreen } from './CustomerPageScreen';

/** One read for one request: the tab's name and the page share it. */
const readOnce = cache((apiUrl: string, token: string) => readCustomerPage(apiUrl, token));

/** The tab and a messenger's link preview carry the solar company's name, as the page's head does. */
export async function customerPageMetadata(apiUrl: string, token: string): Promise<Metadata> {
  const first = await readOnce(apiUrl, token);
  return first.kind === 'page' ? { title: first.page.company.name } : {};
}

/**
 * The customer's page, read on the server first: the price and the answer controls are in
 * the first paint, before any picture or script has come. The read carries no visitor's cookie and
 * records no open — an open is sent by the drawn page alone, so a messenger's link
 * preview never counts as one. An address no link has is the route's not-found.
 *
 * No search engine indexes the page or follows it. The line is drawn here, beside the
 * page, and not in the route's metadata: Next writes its own `noindex` on every not-found, so a
 * metadata line would state robots twice there.
 */
export async function CustomerPageRoute({ apiUrl, token }: { apiUrl: string; token: string }) {
  const first = await readOnce(apiUrl, token);
  if (first.kind === 'gone') notFound();
  // A second link keeps this page mounted with new params: keyed by the token, it starts afresh.
  return (
    <>
      <meta name="robots" content="noindex, nofollow" />
      <CustomerPageScreen
        key={token}
        token={token}
        initial={first.kind === 'page' ? first.page : null}
      />
    </>
  );
}
