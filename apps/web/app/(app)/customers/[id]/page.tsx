import { CustomerPage } from '../../../../features/customer';

export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  return <CustomerPage id={(await params).id} />;
}
