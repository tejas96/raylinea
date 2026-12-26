import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Refunds from '../../_pages/Refunds';

export const metadata = pageMetadata(defaultLocale, 'Refunds');

export default function Page() {
  return <Refunds locale={defaultLocale} />;
}
