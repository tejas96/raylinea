import { pageMetadata } from '../../../routing/seo';
import Operations from '../../_pages/Operations';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Operations');
}

export default async function Page({ params }: Props) {
  return <Operations locale={(await params).locale} />;
}
