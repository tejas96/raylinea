import { pageMetadata } from '../../../routing/seo';
import Refunds from '../../_pages/Refunds';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Refunds');
}

export default async function Page({ params }: Props) {
  return <Refunds locale={(await params).locale} />;
}
