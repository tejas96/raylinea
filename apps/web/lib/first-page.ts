import { matchLanguage, UI_SOURCE_LOCALE, type UiLanguage } from '@raylinea/domain';
import { cookies, headers } from 'next/headers';
import { leaveCaller } from './caller';
import { webEnv } from './env';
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

export interface FirstPage extends Kept {
  readonly language: UiLanguage;
  /** Whether a phone asks: nobody knows yet how wide the window is, and a phone's is narrow. */
  readonly isPhone: boolean;
}

/** How the first page is drawn, before anybody is known: as this browser kept it, else as it asks. */
export async function firstPage(): Promise<FirstPage> {
  const [jar, sent] = await Promise.all([cookies(), headers()]);
  const kept = keptFrom((name) => jar.get(name)?.value);
  const asked = askedLanguages(sent.get('accept-language') ?? '');
  return {
    ...kept,
    language: kept.language ?? matchLanguage(asked) ?? UI_SOURCE_LOCALE,
    isPhone: /\bmobi/i.test(sent.get('user-agent') ?? ''),
  };
}

/** What the browser would say with a call of its own. The api reads the session from it, and who calls. */
const CALLS_WITH = ['cookie', 'user-agent', 'x-forwarded-for'] as const;

/** The number for which the first page gets its caller (`takeCaller`): it reads as the person in front of it. */
export async function callerTicket(): Promise<string> {
  const sent = await headers();
  const said = CALLS_WITH.flatMap((name) => {
    const value = sent.get(name);
    return value === null ? [] : [[name, value] as const];
  });
  return leaveCaller({ baseUrl: webEnv.NEXT_PUBLIC_API_URL, headers: Object.fromEntries(said) });
}
