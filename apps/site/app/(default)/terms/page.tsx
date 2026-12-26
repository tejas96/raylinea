import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Terms from '../../_pages/Terms';

export const metadata = pageMetadata(defaultLocale, 'Terms');

export default function Page() {
  return <Terms locale={defaultLocale} />;
}
