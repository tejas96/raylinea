import { SITE_DETAILS_FROM_PROPOSALS } from '@raylinea/studio/host';
import { SiteDetailsScreen } from '@raylinea/studio/studio';

/** Route entry for /designs/<id>/site — routing only: the Site details a design starts with. `?from=` as the design's. */
export default async function SiteDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  const fromProposals = from === SITE_DETAILS_FROM_PROPOSALS;
  return <SiteDetailsScreen key={id} designId={id} fromProposals={fromProposals} />;
}
