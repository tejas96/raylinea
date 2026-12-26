import { pageMetadata } from '../../../routing/seo';
import Studio from '../../_pages/Studio';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Studio');
}

export default async function Page({ params }: Props) {
  return <Studio locale={(await params).locale} />;
}
