import { pageMetadata } from '../../routing/seo';

export { default } from '../_home';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  return pageMetadata((await params).locale, 'Home');
}
