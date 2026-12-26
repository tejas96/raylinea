import { pageMetadata } from '../../../routing/seo';
import Papers from '../../_pages/Papers';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Papers');
}

export default async function Page({ params }: Props) {
  return <Papers locale={(await params).locale} />;
}
