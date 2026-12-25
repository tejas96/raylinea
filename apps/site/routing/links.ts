export const defaultLocale = 'en';

type QueryRule = { default: string; accepts: (value: string) => boolean };
export type Destination = {
  slug: string;
  ready: boolean;
  query: Record<string, QueryRule>;
  anchors: readonly string[];
};

export const pages = {
  Home: { slug: '', ready: false, query: {}, anchors: [] },
} satisfies Record<string, Destination>;

export type Page = keyof typeof pages;

export function parseSelection(page: Destination, search: URLSearchParams) {
  const values: Record<string, string> = {};
  for (const [key, rule] of Object.entries(page.query)) {
    const [value, duplicate] = search.getAll(key);
    values[key] =
      value !== undefined && duplicate === undefined && rule.accepts(value) ? value : rule.default;
  }
  return values;
}

// Use a validated locale from the language menu. Never copy arbitrary search keys into a share link.
export function href(
  locale: string,
  page: Destination,
  current?: Pick<URL, 'searchParams' | 'hash'>,
) {
  const segments = [locale === defaultLocale ? '' : locale, page.slug].filter(Boolean);
  const path = `/${segments.join('/')}`;
  if (!current) return path;

  const query = new URLSearchParams();
  const selection = parseSelection(page, current.searchParams);
  for (const [key, rule] of Object.entries(page.query)) {
    const value = selection[key];
    if (value !== undefined && value !== rule.default) query.set(key, value);
  }
  const hash = page.anchors.includes(current.hash.slice(1)) ? current.hash : '';
  return path + (query.size ? `?${query}` : '') + hash;
}
