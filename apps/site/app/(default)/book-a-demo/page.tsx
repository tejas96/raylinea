import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Demo from '../../_pages/Demo';

export const metadata = pageMetadata(defaultLocale, 'Demo');

export default function Page() {
  return <Demo locale={defaultLocale} />;
}
