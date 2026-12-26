import { pageMetadata } from '../../../routing/seo';
import GroundMount from '../../_pages/GroundMount';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'GroundMount');
}

export default async function Page({ params }: Props) {
  return <GroundMount locale={(await params).locale} />;
}
