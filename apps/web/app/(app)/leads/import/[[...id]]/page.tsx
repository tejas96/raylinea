import { notFound } from 'next/navigation';
import { ImportPage } from '../../../../../features/leads/import';

/** A new list, and with an id one that was brought in. */
export default async function LeadImport({ params }: { params: Promise<{ id?: string[] }> }) {
  const { id = [] } = await params;
  if (id.length > 1) notFound();
  return <ImportPage id={id[0] ?? null} />;
}
