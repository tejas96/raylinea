import type { Metadata } from 'next';
import { PrintHandoverScreen } from '../../../../../features/studio/print';
import '@raylinea/theme/print.css';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/**
 * Route entry for /print/handover/<paperId>?grant=… — routing only. The document renderer alone opens it; the
 * grant in the query is its whole authority, and the api refuses a page without one that holds.
 */
export default async function PrintHandoverPage({
  params,
  searchParams,
}: {
  params: Promise<{ paperId: string }>;
  searchParams: Promise<{ grant?: string | string[] }>;
}) {
  const [{ paperId }, { grant }] = await Promise.all([params, searchParams]);
  return <PrintHandoverScreen paperId={paperId} grant={typeof grant === 'string' ? grant : ''} />;
}
