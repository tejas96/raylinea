import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Company from '../../_pages/Company';

export const metadata = pageMetadata(defaultLocale, 'Company');

export default function Page() {
  return <Company locale={defaultLocale} />;
}
