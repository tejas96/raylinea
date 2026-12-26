import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Privacy from '../../_pages/Privacy';

export const metadata = pageMetadata(defaultLocale, 'Privacy');

export default function Page() {
  return <Privacy locale={defaultLocale} />;
}
