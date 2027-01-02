import format from '@eloqnt/icu-minify/format';
import type { TranslatedText, UiLanguage } from '@raylinea/contracts';
import {
  directionOf,
  type FormatPack,
  formatNumber,
  languageRead,
  type PackLabel,
} from '@raylinea/domain';
import * as cardinals from 'make-plural/cardinals';
import { loadAllWords, type Pack } from './load-words';
import type { CommonRich, CommonWords, Packs, RichPacks, RichWords, Words } from './made/words';
import type { Line, Message, PreparedWords } from './prepared';

/**
 * The one way a name becomes words. No React, no globals, and nothing of `Intl` but the market's number:
 * the iPhone's engine has no plural rules of its own, so they come with the product.
 */

/** The names that somebody can say who asked for these parts of the product: theirs, and the common ones. */
type NamesIn<Area extends Pack> =
  | keyof CommonWords
  | (Area extends Pack ? keyof Packs[Area] & keyof Words : never);
export type RichNamesIn<Area extends Pack> =
  | keyof CommonRich
  | (Area extends Pack ? keyof RichPacks[Area] & keyof RichWords : never);

/** A word's name: `timeline.today`. */
export type WordName = keyof Words;

type Given<Values> = Values extends undefined ? [] : [values: Values];

/** What a tag in a text becomes: `<b>…</b>` is given its words and returns a part of the line. */
export type Tag<Part> = (words: readonly (string | Part)[]) => Part;
type RichValues<Values, Part> = {
  [Name in keyof Values]: Values[Name] extends 'tag' ? Tag<Part> : Values[Name];
};

/**
 * Plain words. A count goes in as a number and comes out the market's way. `Translate` alone says what is on
 * every page, `Translate<'lead'>` also the words of that part.
 */
export type Translate<Area extends Pack = never> = <Name extends NamesIn<Area>>(
  name: Name,
  ...values: Given<Words[Name]>
) => TranslatedText;

/** What reads a market pack's labels. Their translations are a part of their own: `market`. */
type MarketWords = (label: PackLabel, name: string) => TranslatedText;

export interface Translator<Area extends Pack = Pack> {
  readonly language: UiLanguage;
  readonly dir: 'ltr' | 'rtl';
  readonly t: Translate<Area>;
  /** Words with bold or a link in them, as a list of its parts. */
  readonly rich: <Name extends RichNamesIn<Area>, Part>(
    name: Name,
    values: RichValues<RichWords[Name], Part>,
  ) => readonly (string | Part)[];
  /**
   * A market pack's label. `name` is its word's (`packLabels`), and any text may come: a pack can be
   * newer than this app. With no translation it is the pack's own English.
   */
  readonly marketWords: 'market' extends Area ? MarketWords : undefined;
}

/** How the company's market writes a number. */
export type Market = Pick<FormatPack, 'locale'>;
/** Before a company is known, as on the page to sign in. */
const NO_MARKET: Market = { locale: 'en-u-nu-latn' };

type PluralRule = (count: number) => string;
const RULES = cardinals as Readonly<Record<string, PluralRule | undefined>>;
const ONE_FORM: PluralRule = () => 'other';

const ruleOf = (language: string): PluralRule =>
  RULES[language.replace('-', '_')] ?? RULES[language.split('-')[0] ?? ''] ?? ONE_FORM;

const isEnglish = (line: Line): line is { readonly en: Message } =>
  typeof line === 'object' && 'en' in line;

const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

/** An Arabic name in an English line keeps its own direction, and the line keeps its own. */
function held(value: unknown): unknown {
  return typeof value === 'string' && RIGHT_TO_LEFT.test(value) ? `\u2068${value}\u2069` : value;
}

type FormatValues = NonNullable<Parameters<typeof format<unknown>>[2]>;
type Formatters = Parameters<typeof format>[3]['formatters'];

function formattersOf(market: Market, language: string): Formatters {
  const select = ruleOf(language);
  return {
    getNumberFormat: () => ({ format: (value: number) => formatNumber(market, value) }),
    getPluralRules: () => ({ select }),
    // The word tool refuses a date in a text.
    getDateTimeFormat: () => ({}),
  } as unknown as Formatters;
}

export interface TranslatorOf {
  readonly language: UiLanguage;
  /** What is on every page, and the words of each part that was asked for. */
  readonly words: readonly PreparedWords[];
  readonly market: Market | null;
}

/** A translator of words already loaded. Make one for each request and each mount, never one for a module. */
export function translatorOf({ language, words, market }: TranslatorOf): Translator {
  const own = formattersOf(market ?? NO_MARKET, language);
  const english = formattersOf(market ?? NO_MARKET, 'en');
  const dir = directionOf(language);

  const say = (line: Line, values: object = {}) => {
    const given = Object.fromEntries(
      Object.entries(values).map(([name, value]) => [name, held(value)]),
    ) as FormatValues;
    if (!isEnglish(line)) return format<unknown>(line, language, given, { formatters: own });
    const said = format<unknown>(line.en, 'en', given, { formatters: english });
    // An English line in a right-to-left page keeps its full stop at its own end.
    return dir === 'rtl' && typeof said === 'string' ? `\u2066${said}\u2069` : said;
  };
  const found = (name: string): Line | undefined =>
    words.find((each) => each[name] !== undefined)?.[name];
  // A name with no line cannot be asked for: the types and the lines are made from the same file.
  const lineOf = (name: string): Line => found(name) ?? name;

  return {
    language,
    dir,
    t: (name, ...[values]: readonly (object | undefined)[]) =>
      say(lineOf(name), values) as TranslatedText,
    rich: <Part>(name: string, values: object) => {
      const said = say(lineOf(name), values);
      return (Array.isArray(said) ? said : [said]) as (string | Part)[];
    },
    marketWords: (label, name) => {
      const line = found(name);
      return (line === undefined ? label.en : say(line)) as TranslatedText;
    },
  };
}

/** The translator of one reader, for the server: a page, a mail, a push. Their market says which English. */
export async function createTranslator(
  chosen: UiLanguage,
  market: Pick<FormatPack, 'locale' | 'languages'> | null,
): Promise<Translator> {
  const language = languageRead(chosen, market);
  return translatorOf({ language, words: await loadAllWords(language), market });
}
