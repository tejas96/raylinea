import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Operations from '../../_pages/Operations';

export const metadata = pageMetadata(defaultLocale, 'Operations');

export default function Page() {
  return <Operations locale={defaultLocale} />;
}
