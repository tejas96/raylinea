import { inventory } from '../routing/seo';

export const dynamic = 'force-static';

export default function sitemap() {
  return inventory();
}
