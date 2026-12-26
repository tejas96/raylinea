import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Crm from '../../_pages/Crm';

export const metadata = pageMetadata(defaultLocale, 'Crm');

export default function Page() {
  return <Crm locale={defaultLocale} />;
}
