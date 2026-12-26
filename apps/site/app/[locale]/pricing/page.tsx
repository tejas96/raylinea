import { pageMetadata } from '../../../routing/seo';
import Pricing from '../../_pages/Pricing';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Pricing');
}

export default async function Page({ params }: Props) {
  return <Pricing locale={(await params).locale} />;
}
