export const defaultLocale = 'en';

type QueryRule = { default: string; accepts: (value: string) => boolean };
export type Destination = {
  slug: string;
  ready: boolean;
  query: Record<string, QueryRule>;
  anchors: readonly string[];
};

/** Why a visitor writes to us. The demo page starts its message with it. */
export const demoTopics = ['roof', 'price'] as const;
export type DemoTopic = (typeof demoTopics)[number];

/** The part of a page where a visitor asks to be told when its thing is ready. */
export const tellMe = 'tell-me';

const plain = { ready: false, query: {}, anchors: [] } as const;

export const pages = {
  Home: {
    ...plain,
    slug: '',
    query: { scene: { default: 'residential', accepts: (value) => value === 'commercial' } },
  },
  Studio: { ...plain, slug: 'studio' },
  Papers: { ...plain, slug: 'bom-and-drawings', anchors: ['bom'] },
  Proposals: { ...plain, slug: 'proposals' },
  Crm: { ...plain, slug: 'crm-and-projects' },
  GroundMount: { ...plain, slug: 'ground-mount', anchors: [tellMe] },
  Operations: { ...plain, slug: 'operations-and-maintenance', anchors: [tellMe] },
  Pricing: { ...plain, slug: 'pricing' },
  Demo: {
    ...plain,
    slug: 'book-a-demo',
    query: {
      topic: { default: 'roof', accepts: (value) => demoTopics.some((topic) => topic === value) },
      size: { default: '', accepts: (value) => /^\d{1,5}$/.test(value) },
    },
  },
  Company: { ...plain, slug: 'company' },
  Privacy: { ...plain, slug: 'privacy' },
  Terms: { ...plain, slug: 'terms' },
  Refunds: { ...plain, slug: 'refunds' },
} satisfies Record<string, Destination>;

export type Page = keyof typeof pages;

export function parseSelection<Of extends Destination>(page: Of, search: URLSearchParams) {
  const values: Record<string, string> = {};
  for (const [key, rule] of Object.entries(page.query)) {
    const [value, duplicate] = search.getAll(key);
    values[key] =
      value !== undefined && duplicate === undefined && rule.accepts(value) ? value : rule.default;
  }
  return values as Record<keyof Of['query'], string>;
}

/** A button that goes to a page: its words and its address. */
export type Action = { label: string; path: string };

/** The demo page with the reason of the visitor, so its message starts with it. */
export function demoPath(path: string, topic: DemoTopic, kw?: number) {
  return `${path}?topic=${topic}${kw === undefined ? '' : `&size=${kw}`}`;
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
  const selection: Record<string, string> = parseSelection(page, current.searchParams);
  for (const [key, rule] of Object.entries(page.query)) {
    const value = selection[key];
    if (value !== undefined && value !== rule.default) query.set(key, value);
  }
  const hash = page.anchors.includes(current.hash.slice(1)) ? current.hash : '';
  return path + (query.size ? `?${query}` : '') + hash;
}
