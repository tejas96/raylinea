import type { Metadata } from 'next';
import { PrintDrawingsScreen } from '../../../../../features/studio/print';
import '@raylinea/theme/print.css';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/**
 * Route entry for /print/drawings/<paperId>?grant=… — routing only. The document renderer alone opens it; the
 * grant in the query is its whole authority, and the api refuses a page without one that holds.
 */
export default async function PrintDrawingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ paperId: string }>;
  searchParams: Promise<{ grant?: string | string[] }>;
}) {
  const [{ paperId }, { grant }] = await Promise.all([params, searchParams]);
  return <PrintDrawingsScreen paperId={paperId} grant={typeof grant === 'string' ? grant : ''} />;
}
