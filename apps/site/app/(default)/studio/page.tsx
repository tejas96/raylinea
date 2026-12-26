import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Studio from '../../_pages/Studio';

export const metadata = pageMetadata(defaultLocale, 'Studio');

export default function Page() {
  return <Studio locale={defaultLocale} />;
}
