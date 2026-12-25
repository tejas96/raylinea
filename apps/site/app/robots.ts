import type { MetadataRoute } from 'next';
import { inventory } from '../routing/seo';
import { site } from './_brand/site';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: inventory().length ? `${site.url}/sitemap.xml` : undefined,
  };
}
