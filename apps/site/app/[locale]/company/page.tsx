import { pageMetadata } from '../../../routing/seo';
import Company from '../../_pages/Company';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).locale, 'Company');
}

export default async function Page({ params }: Props) {
  return <Company locale={(await params).locale} />;
}
