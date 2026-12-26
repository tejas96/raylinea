import { pageMetadata } from '../../../routing/seo';
import Proposals from '../../_pages/Proposals';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Proposals');
}

export default async function Page({ params }: Props) {
  return <Proposals locale={(await params).locale} />;
}
