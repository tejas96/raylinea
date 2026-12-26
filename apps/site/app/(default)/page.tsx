import { defaultLocale } from '../../routing/links';
import { pageMetadata } from '../../routing/seo';
import Home from '../_pages/Home';

export const metadata = pageMetadata(defaultLocale, 'Home');

export default function Page() {
  return <Home locale={defaultLocale} />;
}
