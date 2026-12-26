import { pageMetadata } from '../../../routing/seo';
import Crm from '../../_pages/Crm';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Crm');
}

export default async function Page({ params }: Props) {
  return <Crm locale={(await params).locale} />;
}
