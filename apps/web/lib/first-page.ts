import { matchLanguage, UI_SOURCE_LOCALE, type UiLanguage } from '@raylinea/domain';
import { cookies, headers } from 'next/headers';
import { type Kept, keptFrom } from './keep';

/** The languages a browser asks for, the first wish first: `de-DE,de;q=0.9,en;q=0.8`. */
function askedLanguages(header: string): readonly string[] {
  return header
    .split(',')
    .map((part) => {
      const [tag = '', quality] = part.trim().split(';q=');
      return { tag, wish: quality === undefined ? 1 : Number(quality) };
    })
    .filter(({ tag }) => tag !== '')
    .sort((one, other) => other.wish - one.wish)
    .map(({ tag }) => tag);
}

/** How the first page is drawn, before anybody is known: as this browser kept it, else as it asks. */
export async function firstPage(): Promise<Kept & { readonly language: UiLanguage }> {
  const [jar, sent] = await Promise.all([cookies(), headers()]);
  const kept = keptFrom((name) => jar.get(name)?.value);
  const asked = askedLanguages(sent.get('accept-language') ?? '');
  return { ...kept, language: kept.language ?? matchLanguage(asked) ?? UI_SOURCE_LOCALE };
}
