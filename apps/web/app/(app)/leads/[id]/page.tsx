import { LeadPage } from '../../../../features/customer';

export default async function Lead({ params }: { params: Promise<{ id: string }> }) {
  return <LeadPage id={(await params).id} />;
}
