import { pageMetadata } from '../../../routing/seo';
import Privacy from '../../_pages/Privacy';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Privacy');
}

export default async function Page({ params }: Props) {
  return <Privacy locale={(await params).locale} />;
}
