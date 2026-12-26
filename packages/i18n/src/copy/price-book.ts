import type {
  PriceBookRateKnown,
  PriceBookVersionSummaryWire,
  TranslatedText,
} from '@raylinea/contracts';
import {
  PRICE_BOOK_RATE_BASES,
  type PriceBookPublishProblem,
  type PriceBookRateBasis,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { attemptFailureMessageId, INTERNAL_ERROR } from './api-error';
import { catalogTableWords } from './catalog-words';
import { FILTER_PANEL } from './filter-panel';
import { numberFieldWords } from './number-field';
import { SEARCH_FIELD } from './search-field';
import { SELECT } from './select';

/** Catalog settings' Rates panel, chosen once for both apps (Law 11). */
export const PRICE_BOOK = {
  priceBook: /*i18n*/ { id: 'Price book' },
  version: /*i18n*/ { id: 'V{number}' },
  /** A version tile's disc in the list (s-versions): lower case, as the board writes it. */
  versionTag: /*i18n*/ { id: 'v{number}' },
  marginSince: /*i18n*/ { id: 'Margin {margin} · since {date}' },
  pastVersions: /*i18n*/ { id: 'past versions' },
  noVersion: /*i18n*/ { id: 'No version yet' },
  startVersion: /*i18n*/ { id: 'Start version {number}' },
  searchRates: /*i18n*/ { id: 'Search rates' },
  chargedLabel: /*i18n*/ { id: 'How the rate is charged' },
  allBases: /*i18n*/ { id: 'All' },
  rate: /*i18n*/ { id: 'Rate' },
  charged: /*i18n*/ { id: 'Charged' },
  amount: /*i18n*/ { id: 'Amount' },
  ratesInForce: /*i18n*/ { id: 'Rates in force' },
  groupCount: /*i18n*/ { id: '{count}' },
  noRates: /*i18n*/ { id: 'No rates yet' },
  noRatesBody: /*i18n*/ {
    id: 'Proposals price only hardware until you add rates. Your first set becomes version 1.',
  },
  addFirstRate: /*i18n*/ { id: 'Add your first rate' },
  noMatch: /*i18n*/ { id: 'No rate matches.' },
  versions: /*i18n*/ { id: 'Versions' },
  versionsCount: /*i18n*/ {
    id: '{count, plural, one {Price book · # version} other {Price book · # versions}}',
  },
  versionTitle: /*i18n*/ { id: 'Version {number}' },
  onBy: /*i18n*/ { id: '{date} · {name}' },
  inForce: /*i18n*/ { id: 'In force' },
  readOnly: /*i18n*/ { id: 'Read-only' },
  backToVersions: /*i18n*/ { id: 'Back to versions' },
  defaultMargin: /*i18n*/ { id: 'Default margin' },
  rates: /*i18n*/ { id: 'Rates' },
  startsFrom: /*i18n*/ { id: 'Starts from version {number}' },
  startsFresh: /*i18n*/ { id: 'Your first price book' },
  whatChanged: /*i18n*/ { id: 'What changed' },
  /** Under *What changed* when it is the one thing holding the version back. */
  noteNeeded: /*i18n*/ { id: 'Say what changed to save this version.' },
  addRate: /*i18n*/ { id: 'Add a rate' },
  moreVersions: /*i18n*/ { id: 'Show more versions' },
  rateName: /*i18n*/ { id: 'Rate name' },
  rateAmount: /*i18n*/ { id: 'Amount, {name}' },
  rateBasis: /*i18n*/ { id: 'How {name} is charged' },
  removeRate: /*i18n*/ { id: 'Remove {name}' },
  /** A row's name in its labels before any name is typed. */
  unnamedRate: /*i18n*/ { id: 'the new rate' },
  /** The rate sheet's title before the rate has a name. */
  newRate: /*i18n*/ { id: 'New rate' },
  was: /*i18n*/ { id: 'was {amount}' },
  changed: /*i18n*/ { id: 'Changed' },
  inForceAtOnce: /*i18n*/ {
    id: 'Version {next} goes in force at once. Version {current} stays readable.',
  },
  firstInForce: /*i18n*/ { id: 'Version 1 goes in force at once.' },
  saveAs: /*i18n*/ { id: 'Save as version {number}' },
  cancel: /*i18n*/ { id: 'Cancel' },
  close: /*i18n*/ { id: 'Close' },
  saved: /*i18n*/ { id: 'Version {number} is in force' },
  steelTwice: /*i18n*/ {
    id: "The version wasn't saved: it holds one price for a kg of steel, and {names} is a second. Give it another basis.",
  },
  newer: /*i18n*/ {
    id: "The version wasn't saved: another one came in force after you opened this. Close this and start from the new one.",
  },
  unreadRefused: /*i18n*/ {
    id: "The version wasn't saved: a rate this app can't show was refused. Update the app first.",
  },
  refused: /*i18n*/ { id: "The version wasn't saved: the server refused it. Nothing changed." },
  unread: /*i18n*/ {
    id: '{count, plural, one {# rate needs the newer app to show. It stays as it is.} other {# rates need the newer app to show. They stay as they are.}}',
  },
  loadFailed: /*i18n*/ { id: "The price book didn't load." },
  tryAgain: /*i18n*/ { id: 'Try again' },
} as const;

/** How a rate is charged, as the badge and the group overline say it. */
const BASIS: Record<PriceBookRateBasis, { id: string }> = {
  per_job: /*i18n*/ { id: 'Per job' },
  per_kw: /*i18n*/ { id: 'Per kW' },
  per_visit: /*i18n*/ { id: 'Per visit' },
  per_metre: /*i18n*/ { id: 'Per metre' },
  per_kg_steel: /*i18n*/ { id: 'Per kg of steel' },
};

export const rateBasisWord = (t: Translator['t'], basis: PriceBookRateBasis) => t(BASIS[basis]);

const bases = (t: Translator['t']) =>
  Object.fromEntries(
    PRICE_BOOK_RATE_BASES.map((basis) => [basis, rateBasisWord(t, basis)]),
  ) as Record<PriceBookRateBasis, TranslatedText>;

/** The Rates panel's fixed words. */
export function catalogRatesWords(t: Translator['t']) {
  return {
    bases: bases(t),
    searchRates: t(PRICE_BOOK.searchRates),
    clearSearch: t(SEARCH_FIELD.clear),
    chargedLabel: t(PRICE_BOOK.chargedLabel),
    allBases: t(PRICE_BOOK.allBases),
    rate: t(PRICE_BOOK.rate),
    charged: t(PRICE_BOOK.charged),
    amount: t(PRICE_BOOK.amount),
    ratesInForce: t(PRICE_BOOK.ratesInForce),
    noRates: t(PRICE_BOOK.noRates),
    noRatesBody: t(PRICE_BOOK.noRatesBody),
    addFirstRate: t(PRICE_BOOK.addFirstRate),
    noMatch: t(PRICE_BOOK.noMatch),
    loadFailed: t(PRICE_BOOK.loadFailed),
    tryAgain: t(PRICE_BOOK.tryAgain),
    loading: t(LOADING),
    table: catalogTableWords(t),
    unread: (count: number) => t(PRICE_BOOK.unread, { count }),
  };
}

/** Why a publish did not land, in the editor's words: only the one with no answer says *try again*. */
export function priceBookProblemOf(t: Translator['t'], problem: PriceBookPublishProblem) {
  switch (problem.kind) {
    case 'steel_twice':
      return t(PRICE_BOOK.steelTwice, { names: problem.names.join(', ') });
    case 'newer':
      return t(PRICE_BOOK.newer);
    case 'unread':
      return t(PRICE_BOOK.unreadRefused);
    case 'refused':
      return t(PRICE_BOOK.refused);
    case 'failed':
      /* No clear answer: the attempt's own words, which never claim nothing changed. */
      return t(
        attemptFailureMessageId({ failure: problem.failure, code: problem.code ?? undefined }) ??
          INTERNAL_ERROR,
      );
  }
}

/** A version body's fixed words, the list, the read-only view and the editor alike. */
export function catalogVersionWords(t: Translator['t']) {
  return {
    bases: bases(t),
    inForce: t(PRICE_BOOK.inForce),
    readOnly: t(PRICE_BOOK.readOnly),
    defaultMargin: t(PRICE_BOOK.defaultMargin),
    rates: t(PRICE_BOOK.rates),
    whatChanged: t(PRICE_BOOK.whatChanged),
    addRate: t(PRICE_BOOK.addRate),
    moreVersions: t(PRICE_BOOK.moreVersions),
    changed: t(PRICE_BOOK.changed),
    was: (amount: string) => t(PRICE_BOOK.was, { amount }),
    loadFailed: t(PRICE_BOOK.loadFailed),
    tryAgain: t(PRICE_BOOK.tryAgain),
    loading: t(LOADING),
    numberField: numberFieldWords(t),
    unread: (count: number) => t(PRICE_BOOK.unread, { count }),
  };
}

const LOADING = /*i18n*/ { id: 'Loading the price book' };

/** The Rates strip: the version in force and its margin, and *Start version N* for the grant. */
export function priceBookStripWords(
  t: Translator['t'],
  version: { readonly number: number; readonly margin: string; readonly since: string } | null,
  administers: boolean,
) {
  const next = (version?.number ?? 0) + 1;
  return {
    title: t(PRICE_BOOK.priceBook),
    tag: version === null ? null : t(PRICE_BOOK.version, { number: version.number }),
    tagAs: 'chip' as const,
    detail:
      version === null
        ? t(PRICE_BOOK.noVersion)
        : t(PRICE_BOOK.marginSince, { margin: version.margin, date: version.since }),
    link: version === null ? null : t(PRICE_BOOK.pastVersions),
    action: administers && version !== null ? t(PRICE_BOOK.startVersion, { number: next }) : null,
  };
}

/**
 * One rate of the new version as the editor's list shows it (s-version-new): its name as the
 * company wrote it, and its struck *was* once its amount moved.
 */
export function versionRowWords(
  t: Translator['t'],
  rate: { readonly name: string; readonly amount: string; readonly was: string | null },
  money: (amount: string) => string,
) {
  const { name } = rate;
  return {
    name,
    /* Compared as figures: the wire writes *6500.00*, a typed amount *6500*. */
    was: rate.was !== null && Number(rate.was) !== Number(rate.amount) ? money(rate.was) : null,
    labels: { amount: t(PRICE_BOOK.rateAmount, { name }) },
  };
}

/**
 * The rate sheet: a rate's one name, written in the language the company chooses and shown as
 * written to every reader, its basis and *Remove*.
 */
export function rateSheetWords(
  t: Translator['t'],
  rate: { readonly name: string },
  added: boolean,
) {
  const written = rate.name.trim();
  const named = written === '' ? t(PRICE_BOOK.unnamedRate) : written;
  return {
    title: written === '' ? t(PRICE_BOOK.newRate) : written,
    nameLabel: t(PRICE_BOOK.rateName),
    basis: t(PRICE_BOOK.rateBasis, { name: named }),
    select: { placeholder: t(SELECT.placeholder), closeLabel: t(SELECT.closeList) },
    remove: added ? null : t(PRICE_BOOK.removeRate, { name: named }),
    ...rateSheetActs(t),
  };
}

/** The rate sheet's two acts: the same whichever rate is open, so a closing sheet keeps its words. */
export function rateSheetActs(t: Translator['t']) {
  return { done: t(FILTER_PANEL.done), cancel: t(PRICE_BOOK.cancel) };
}

/** One version as the list shows it: its note, *date · who*, its year and margin. */
export function versionSummaryOf(
  t: Translator['t'],
  summary: PriceBookVersionSummaryWire,
  formats: {
    readonly date: (value: string) => string;
    readonly year: (value: string) => string;
    readonly margin: (pct: string) => string;
  },
) {
  return {
    id: summary.id,
    number: summary.number,
    tag: t(PRICE_BOOK.versionTag, { number: summary.number }),
    note: summary.note,
    byline: t(PRICE_BOOK.onBy, {
      date: formats.date(summary.publishedAt),
      name: summary.publishedBy.name ?? '',
    }),
    year: formats.year(summary.publishedAt),
    margin: formats.margin(summary.defaultMarginPct),
    inForce: summary.active,
  };
}

/** A version's rates, each named as the company wrote it. */
export function versionRatesOf(rates: readonly PriceBookRateKnown[]) {
  return rates.map((rate, at) => ({
    key: String(at),
    name: rate.name,
    basis: rate.basis,
    amount: rate.amount,
  }));
}
