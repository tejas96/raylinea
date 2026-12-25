import 'server-only';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { notFound } from 'next/navigation';
import { createTranslator } from 'next-intl';
import { defaultLocale, type Page, pages } from '../routing/links';
import english from './messages/en.json';
import { type Messages, object, validateMessages } from './validate';

type Pack = {
  code: string;
  label: string;
  dir: 'ltr' | 'rtl';
  unavailable: string[];
  messages: Messages;
};

function readPack(file: string, code: string): Pack | undefined {
  const data: unknown = JSON.parse(
    readFileSync(join(process.cwd(), 'i18n', 'messages', file), 'utf8'),
  );
  if (!object(data) || !object(data.locale)) throw new Error('Missing locale header');
  const { label, dir, status, unavailable = [] } = data.locale;
  if (typeof label !== 'string' || !label.trim() || (dir !== 'ltr' && dir !== 'rtl')) {
    throw new Error('Expected a native label and ltr or rtl direction');
  }
  if (status === 'draft') return;
  if (status !== 'published') throw new Error('Expected draft or published');
  if (
    !Array.isArray(unavailable) ||
    unavailable.some(
      (id) =>
        typeof id !== 'string' ||
        !Object.hasOwn(pages, id) ||
        id === 'Home' ||
        code === defaultLocale,
    )
  ) {
    throw new Error('Invalid unavailable page list');
  }
  const expected = Object.fromEntries(
    Object.entries(english.messages).filter(([key]) => !unavailable.includes(key)),
  );
  validateMessages(data.messages, expected, code, 'messages');
  return { code, label, dir, unavailable, messages: data.messages as Messages };
}

function discover() {
  const packs = new Map<string, Pack>();
  const reserved = new Set(['_next', 'api', 'public']);
  const paths = new Set<string>();
  for (const { slug } of Object.values(pages)) {
    const first = slug.split('/')[0] ?? '';
    if (
      paths.has(slug) ||
      (slug && !/^[a-z0-9]+(?:[-/][a-z0-9]+)*$/.test(slug)) ||
      reserved.has(first)
    ) {
      throw new Error(`Reserved, duplicate or invalid page path: ${slug}`);
    }
    paths.add(slug);
  }
  const files = readdirSync(join(process.cwd(), 'i18n', 'messages'))
    .filter((file) => file.endsWith('.json'))
    .sort();
  for (const file of files) {
    try {
      const code = file.slice(0, -'.json'.length);
      if (
        Intl.getCanonicalLocales(code)[0] !== code ||
        reserved.has(code) ||
        [...paths].some((path) => path.split('/')[0] === code.toLowerCase())
      ) {
        throw new Error('Use a canonical, unreserved locale code');
      }
      const pack = readPack(file, code);
      if (pack) packs.set(code, pack);
    } catch (error) {
      throw new Error(`${file}: ${String(error)}`);
    }
  }
  if (!packs.has(defaultLocale)) throw new Error('English must be published');
  return packs;
}

const packs = discover();

export function languages(page: Page) {
  return [...packs.values()]
    .filter((pack) => !pack.unavailable.includes(page))
    .map(({ code, label, dir }) => ({ code, label, dir }));
}

export function language(code: string, page: Page) {
  const pack = packs.get(code);
  if (!pack || pack.unavailable.includes(page)) notFound();
  return {
    dir: pack.dir,
    translate: createTranslator({
      locale: code,
      messages: pack.messages,
      onError(error) {
        throw error;
      },
    }),
  };
}
