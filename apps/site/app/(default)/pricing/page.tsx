import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Pricing from '../../_pages/Pricing';

export const metadata = pageMetadata(defaultLocale, 'Pricing');

export default function Page() {
  return <Pricing locale={defaultLocale} />;
}
