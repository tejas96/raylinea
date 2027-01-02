/**
 * The UI language set, and what a pack-declared label looks like in it.
 *
 * **The set lives HERE, not in contracts**: this package imports nothing in the workspace, and a date
 * needs the reader's language. Contracts re-exports it.
 *
 * Per-USER, not per-tenant, and distinct from the tenant's MARKET: a Marathi-reading user
 * in an Indian tenant still reads INR in lakh/crore grouping. Never derive one from the other.
 *
 * **A new language is one line in `LANGUAGES` and one file, `packages/i18n/words/<code>.json`.** A kind of
 * one that is there names it in `over`, and its file holds only the lines that differ.
 */

/** How a script is written. A language names its script, so one of an unlisted script adds a line here. */
const SCRIPTS = {
  Arab: { dir: 'rtl' },
  Armn: { dir: 'ltr' },
  Beng: { dir: 'ltr' },
  Cyrl: { dir: 'ltr' },
  Deva: { dir: 'ltr' },
  Ethi: { dir: 'ltr' },
  Geor: { dir: 'ltr' },
  Grek: { dir: 'ltr' },
  Gujr: { dir: 'ltr' },
  Guru: { dir: 'ltr' },
  Hans: { dir: 'ltr' },
  Hant: { dir: 'ltr' },
  Hebr: { dir: 'rtl' },
  Jpan: { dir: 'ltr' },
  Khmr: { dir: 'ltr' },
  Knda: { dir: 'ltr' },
  Kore: { dir: 'ltr' },
  Laoo: { dir: 'ltr' },
  Latn: { dir: 'ltr' },
  Mlym: { dir: 'ltr' },
  Mymr: { dir: 'ltr' },
  Olck: { dir: 'ltr' },
  Orya: { dir: 'ltr' },
  Sinh: { dir: 'ltr' },
  Taml: { dir: 'ltr' },
  Telu: { dir: 'ltr' },
  Thaa: { dir: 'rtl' },
  Thai: { dir: 'ltr' },
  Tibt: { dir: 'ltr' },
} as const satisfies Readonly<Record<string, { readonly dir: 'ltr' | 'rtl' }>>;

export type Script = keyof typeof SCRIPTS;

/** What the product knows about a language beyond its code. */
export interface LanguageFacts {
  /** The language's own name, for a picker. NEVER translated: a reader finds it in their script. */
  readonly name: string;
  /** Its direction comes from it (`directionOf`). */
  readonly script: Script;
  /** `draft` is for us alone: no reader is offered it and no device is matched to it. */
  readonly status: 'live' | 'draft';
  /** Other codes a device gives for it: `no` for `nb`, `zh-TW` for `zh-Hant`. */
  readonly also?: readonly string[];
  /**
   * The language that this one is a kind of: American over English. No device is matched to it, because
   * half the world's browsers ask for `en-US`. It comes with the company's market, or a person chooses it.
   */
  readonly over?: string;
}

/**
 * THE language set, keyed by BCP-47 tag — the key is what `<html lang>`, `Intl` and the word file
 * receive. Its order is the picker's.
 */
export const LANGUAGES = {
  en: { name: 'English', script: 'Latn', status: 'live' },
  'en-US': { name: 'English (US)', script: 'Latn', status: 'live', over: 'en' },
  hi: { name: 'हिन्दी', script: 'Deva', status: 'live' },
  mr: { name: 'मराठी', script: 'Deva', status: 'live' },
  de: { name: 'Deutsch', script: 'Latn', status: 'live' },
} as const satisfies Readonly<Record<string, LanguageFacts>>;

export type UiLanguage = keyof typeof LANGUAGES;

/** A language whose words stand on no other's. */
export type WholeLanguage = {
  [Code in UiLanguage]: (typeof LANGUAGES)[Code] extends { readonly over: string } ? never : Code;
}[UiLanguage];

/** The same set, each line read as plain facts. */
const FACTS: Readonly<Record<UiLanguage, LanguageFacts>> = LANGUAGES;

/** Every code of the set. `Object.keys` keeps the order the lines are written in. */
export const UI_LANGUAGES = Object.keys(LANGUAGES) as readonly UiLanguage[];

/** The languages a reader is offered. */
export const LIVE_LANGUAGES = UI_LANGUAGES.filter((code) => FACTS[code].status === 'live');

const isWhole = (code: UiLanguage): code is WholeLanguage => FACTS[code].over === undefined;

/** The whole language under a kind of one, and a whole one itself. */
export function wholeLanguageOf(code: UiLanguage): WholeLanguage {
  const under = FACTS[code].over;
  return WHOLE_LANGUAGES.find((each) => each === (under ?? code)) ?? UI_SOURCE_LOCALE;
}

const WHOLE_LANGUAGES = UI_LANGUAGES.filter(isWhole);

/** The language a developer writes, and the one shown where a translation is missing. */
export const UI_SOURCE_LOCALE = 'en' satisfies UiLanguage;

/** A code from a stored row, a request or an older or newer app can be any text. */
export function isUiLanguage(code: string): code is UiLanguage {
  return Object.hasOwn(LANGUAGES, code);
}

export function scriptOf(language: UiLanguage): Script {
  return FACTS[language].script;
}

export function directionOf(language: UiLanguage): 'ltr' | 'rtl' {
  return SCRIPTS[scriptOf(language)].dir;
}

const codesOf = (code: UiLanguage) =>
  [code, ...(FACTS[code].also ?? [])].map((c) => c.toLowerCase());

/**
 * The live language for the codes a device or a browser asks for, the first wish first, or `null` when
 * none fits. For each code: the code itself, then each shorter one (`hi-IN` → `hi`), then a live
 * language of the same family (`es-MX` → `es-419`). A kind of a language (`over`) is never the answer.
 */
export function matchLanguage(
  asked: readonly string[],
  live: readonly UiLanguage[] = LIVE_LANGUAGES.filter(isWhole),
): UiLanguage | null {
  for (const wish of asked) {
    const parts = wish.toLowerCase().split('-');
    for (let length = parts.length; length > 0; length -= 1) {
      const code = parts.slice(0, length).join('-');
      const found = live.find((each) => codesOf(each).includes(code));
      if (found !== undefined) return found;
    }
    const family = live.find((each) => codesOf(each).some((c) => c.split('-')[0] === parts[0]));
    if (family !== undefined) return family;
  }
  return null;
}

/** What the market says of languages: the usual ones of its people. */
interface Spoken {
  readonly languages: readonly UiLanguage[];
}

/** The kind of a language that is the usual one in this market, where the market has one of its own. */
const kindIn = (code: UiLanguage, market: Spoken) =>
  market.languages.find((each) => FACTS[each].over === code && FACTS[each].status === 'live');

/** What a person reads who chose this language: English is American in a company in the USA. */
export function languageRead(chosen: UiLanguage, market: Spoken | null): UiLanguage {
  return (market === null ? undefined : kindIn(chosen, market)) ?? chosen;
}

/** The languages that a reader chooses from: where English is American, there is one English. */
export function languagesOffered(market: Spoken | null): readonly UiLanguage[] {
  return LIVE_LANGUAGES.filter((code) => languageRead(code, market) === code);
}

/**
 * A label a pack declares, in English. Its translations are words in `packages/i18n` (`marketWords`), so
 * a new language never changes a pack.
 */
export type PackLabel = Readonly<{ en: string }>;
