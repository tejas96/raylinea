import { CustomerPageRoute, customerPageMetadata } from '@raylinea/studio/customer-link';
import type { Metadata } from 'next';
import { API_URL } from '../../../../lib/env';

interface CustomerLinkProps {
  params: Promise<{ token: string }>;
}

/**
 * A customer's own page is nobody else's to learn the address of: no page it
 * opens is told where the customer came from. Its robots line is `CustomerPageRoute`'s: Next writes
 * its own on the not-found, so one here would state it twice there.
 */
export async function generateMetadata({ params }: CustomerLinkProps): Promise<Metadata> {
  const { token } = await params;
  return { ...(await customerPageMetadata(API_URL, token)), referrer: 'no-referrer' };
}

/**
 * Route entry for /p/<token> — routing only. The open group has no gate: the customer never signs
 * in, and the token in the address is their whole authority.
 */
export default async function CustomerLinkPage({ params }: CustomerLinkProps) {
  const { token } = await params;
  return <CustomerPageRoute apiUrl={API_URL} token={token} />;
}
