import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Papers from '../../_pages/Papers';

export const metadata = pageMetadata(defaultLocale, 'Papers');

export default function Page() {
  return <Papers locale={defaultLocale} />;
}
