import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import Proposals from '../../_pages/Proposals';

export const metadata = pageMetadata(defaultLocale, 'Proposals');

export default function Page() {
  return <Proposals locale={defaultLocale} />;
}
