import { SiteDetailsScreen } from '@raylinea/studio/studio';

/** Route entry for /designs/<id>/site — routing only: the Site details a design starts with. */
export default async function SiteDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SiteDetailsScreen key={id} designId={id} fromProposals />;
}
