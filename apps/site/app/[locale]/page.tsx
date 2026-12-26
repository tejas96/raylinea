import { pageMetadata } from '../../routing/seo';
import Home from '../_pages/Home';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Home');
}

export default async function Page({ params }: Props) {
  return <Home locale={(await params).locale} />;
}
