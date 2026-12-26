import { pageMetadata } from '../../../routing/seo';
import Demo from '../../_pages/Demo';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Demo');
}

export default async function Page({ params }: Props) {
  return <Demo locale={(await params).locale} />;
}
