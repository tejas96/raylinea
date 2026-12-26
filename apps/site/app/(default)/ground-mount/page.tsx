import { defaultLocale } from '../../../routing/links';
import { pageMetadata } from '../../../routing/seo';
import GroundMount from '../../_pages/GroundMount';

export const metadata = pageMetadata(defaultLocale, 'GroundMount');

export default function Page() {
  return <GroundMount locale={defaultLocale} />;
}
