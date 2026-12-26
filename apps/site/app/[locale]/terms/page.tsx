import { pageMetadata } from '../../../routing/seo';
import Terms from '../../_pages/Terms';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Terms');
}

export default async function Page({ params }: Props) {
  return <Terms locale={(await params).locale} />;
}
