import type { Metadata, MetadataRoute } from 'next';
import { site } from '../app/_brand/site';
import { language, languages } from '../i18n/catalog';
import { defaultLocale, href, type Page, pages } from './links';
import releaseSetting from './release.json';

// Only a release build for the verified origin can expose approved content.
const release = releaseSetting.approvedOrigin === site.url;
const origin = new URL(site.url);

// Open Graph asks for a territory, so a pack without one gets its most likely, as hi gives hi_IN.
function openGraphLocale(code: string) {
  const { language, region } = new Intl.Locale(code).maximize();
  return region ? `${language}_${region}` : language;
}

function absolute(locale: string, page: Page) {
  return new URL(href(locale, pages[page]), origin).href;
}

export function pageMetadata(locale: string, page: Page): Metadata {
  const { translate } = language(locale, page);
  const keys = {
    title: `${page}.title`,
    description: `${page}.description`,
    imageAlt: `${page}.imageAlt`,
  } as const;
  const title = translate(keys.title);
  const description = translate(keys.description);
  const canonical = absolute(locale, page);
  const images = [
    {
      url: new URL('/opengraph-image', origin),
      alt: translate(keys.imageAlt),
      width: 1200,
      height: 630,
    },
  ];
  const index = release && pages[page].ready;
  return {
    metadataBase: origin,
    applicationName: site.name,
    title,
    description,
    robots: { index, follow: index },
    alternates: { canonical },
    openGraph: {
      type: 'website',
      siteName: site.name,
      locale: openGraphLocale(locale),
      alternateLocale: languages(page)
        .filter(({ code }) => code !== locale)
        .map(({ code }) => openGraphLocale(code)),
      title,
      description,
      url: canonical,
      images,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export function inventory(): MetadataRoute.Sitemap {
  if (!release) return [];
  return (Object.keys(pages) as Page[]).flatMap((page) => {
    if (!pages[page].ready) return [];
    const variants = languages(page).map(({ code }) => [code, absolute(code, page)] as const);
    const links = Object.fromEntries(variants);
    if (links[defaultLocale]) links['x-default'] = links[defaultLocale];
    return variants.map(([, url]) => ({ url, alternates: { languages: links } }));
  });
}
