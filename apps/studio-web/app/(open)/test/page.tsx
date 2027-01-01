import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TestProductScreen } from '../../../features/test-product';
import { testProductKey } from '../../../lib/test-product';

export const metadata: Metadata = { title: 'Test product' };
/** The key is read at each visit, never at the build. */
export const dynamic = 'force-dynamic';

/** Route entry for /test — routing only. It plays a product that shows the studio; 404 in production. */
export default function TestProductPage() {
  if (testProductKey() === null) notFound();
  return <TestProductScreen />;
}
