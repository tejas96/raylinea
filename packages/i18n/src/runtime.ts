import { type I18n, type Messages, setupI18n } from '@lingui/core';
import {
  LANGUAGES,
  type TranslatedText,
  UI_SOURCE_LOCALE,
  type UiLanguage,
} from '@raylinea/contracts';
import {
  type FormatPack,
  inLanguage,
  type PackLabel,
  type PackWordKind,
  packWordOf,
  withLatinDigits,
} from '@raylinea/domain';
import { loadCatalog, SOURCE_CATALOG } from './languages';
import { studioWords } from './studio-words';

/** A sentence as a copy module authors it: the id IS the English source text — THE CONVENTION. */
export interface MessageRef {
  readonly id: string;
}

/** What a caller needs to turn a message into a string. No React, no globals. */
export interface Translator {
  readonly locale: UiLanguage;
  readonly dir: 'ltr' | 'rtl';
  /** Takes a copy module's descriptor as is, or its id (THE CONVENTION, packages/i18n/CLAUDE.md). */
  t(message: string | MessageRef, values?: Record<string, unknown>): TranslatedText;
}

function idOf(message: string | MessageRef): string {
  return typeof message === 'string' ? message : message.id;
}

/**
 * The ONE way a catalog becomes active. Lingui formats an ICU `#` with `Intl` in `locales`; left to
 * the language alone, Marathi's `#` prints `३` beside a plain `{n}`'s `3`.
 */
function activate(i18n: I18n, locale: UiLanguage, messages: Messages): void {
  i18n.loadAndActivate({
    locale,
    locales: [withLatinDigits(locale)],
    messages,
  });
}

/**
 * A translator bound to ONE locale, for isolated work: a server render, a background job, a
 * PDF export. Each call builds its own `I18n`, so two concurrent requests in different
 * languages cannot see each other's locale.
 *
 * There is deliberately no module-level instance in this package to reach for instead. The
 * previous shape exported one, activated it at import time, and worked only because nothing
 * had two locales at once yet.
 *
 * Store message IDs plus their data — never a translated business record. A record
 * translated at write time is wrong for every other reader of it.
 */
export async function createTranslator(locale: UiLanguage): Promise<Translator> {
  const i18n = setupI18n();
  activate(i18n, locale, await loadCatalog(locale));
  return translatorFor(i18n, locale);
}

/** Whose app reads the catalog: Raylinea's, or the separate studio, which has no leads (`studio-words.ts`). */
type WordsFor = 'raylinea' | 'studio';

/** The live, switchable runtime one app mount owns. The React provider wraps this. */
export interface I18nRuntime {
  /** The Lingui instance this mount owns — hand it to `<I18nProvider>`, never share it. */
  readonly i18n: I18n;
  readonly locale: UiLanguage;
  /** Async because a catalog is fetched. Both platforms get the same signature. */
  setLocale(next: UiLanguage): Promise<void>;
  t(message: string | MessageRef, values?: Record<string, unknown>): TranslatedText;
}

/** The ONE place `TranslatedText` is minted: a message read out of the active catalog. */
function wordsOf(
  i18n: I18n,
  message: string | MessageRef,
  values?: Record<string, unknown>,
): TranslatedText {
  return i18n._(idOf(message), values) as TranslatedText;
}

/**
 * The other source of words: a market pack's own label in the reader's language — a tax id's
 * format line, a routing code's name (the fallback to English where the pack has none).
 * The pack authors it per language, so it is words, minted here like the catalog's.
 */
export function packWords(label: PackLabel, reader: UiLanguage): TranslatedText {
  return inLanguage(label, reader) as TranslatedText;
}

/**
 * A project's market word — a stage, a waited-on party, a wait's reason, a checklist row, an install
 * step — in the reader's language, minted as words like `packWords`; a key the pack does not
 * declare reads as the key itself, shown as sent.
 */
export function projectPackWords(
  pack: FormatPack,
  reader: UiLanguage,
): (kind: PackWordKind, key: string) => TranslatedText {
  return (kind, key) => (packWordOf(pack, kind, key, reader) ?? key) as TranslatedText;
}

function translatorFor(i18n: I18n, locale: UiLanguage): Translator {
  return {
    locale,
    dir: LANGUAGES[locale].dir,
    t: (message, values) => wordsOf(i18n, message, values),
  };
}

/**
 * Builds one mount's runtime. Call it in a `useState` initialiser — NEVER at module scope.
 * Next evaluates a module once per server process and shares it across every request, so a
 * module-scope instance means one visitor's language (and, once a session exists, one
 * visitor's data) is visible to the next.
 *
 * Construction is SYNCHRONOUS and starts on the source catalog, so the first paint is real
 * English rather than a flash of raw keys or a warning storm. Switching to another language
 * is the async path, because that catalog has to be fetched.
 */
export function createI18nRuntime(
  initial: UiLanguage = UI_SOURCE_LOCALE,
  app: WordsFor = 'raylinea',
): I18nRuntime {
  const i18n = setupI18n();
  const use = (locale: UiLanguage, messages: Messages) =>
    activate(i18n, locale, app === 'studio' ? studioWords(messages) : messages);
  use(SOURCE_CATALOG.locale, SOURCE_CATALOG.messages);
  let current = SOURCE_CATALOG.locale;
  let asked = current;
  if (initial !== SOURCE_CATALOG.locale) {
    // Fire-and-forget: the caller gets a usable runtime now and the requested language
    // arrives a tick later. The provider re-renders on Lingui's change event.
    void loadCatalog(initial).then((messages) => {
      use(initial, messages);
      current = initial;
    });
  }
  return {
    i18n,
    get locale() {
      return current;
    },
    async setLocale(next) {
      asked = next;
      if (next === current) return;
      const messages = await loadCatalog(next);
      // A catalog takes time to load, and a later switch may have been asked for meanwhile — the
      // mount following a person who just signed in. The last language asked for wins.
      if (asked !== next) return;
      use(next, messages);
      current = next;
    },
    t: (message, values) => wordsOf(i18n, message, values),
  };
}
