'use client';
import { useMarketRules } from '@raylinea/data/react';
import { LANGUAGES, LIVE_LANGUAGES } from '@raylinea/domain';
import { areaWords } from '@raylinea/i18n/react';
import type { SearchAct } from './use-found';

const { useReader } = areaWords('market');

/** What the company's country calls the fields of a page: a tax number has another name in each market. */
function useMarketFinds(): Readonly<Record<string, readonly string[]>> {
  const { marketWords } = useReader();
  const rules = useMarketRules();
  if (rules.kind !== 'ready') return {};
  const { market, tax, identity, address, payments } = rules.value.pack;
  return {
    'settings-company': [
      ...[...tax.registrationTypes, ...identity.companyNumbers].map(({ type, name }) =>
        marketWords(name, `market.${type}.name`),
      ),
      ...address.parts.map(({ name, label }) =>
        marketWords(label, `market.${market}.address.${name}`),
      ),
    ],
    'settings-paid': payments.accountFields.map(({ name, label }) =>
      marketWords(label, `market.${market}.account.${name}`),
    ),
  };
}

/** The pages with what only the product's own lists know of them: the market's fields, and the languages. */
export function usePageFinds(pages: readonly SearchAct[]): readonly SearchAct[] {
  const { language } = useReader();
  const market = useMarketFinds();
  const [own, english] = [language, 'en'].map(
    (reader) => new Intl.DisplayNames(reader, { type: 'language' }),
  );
  const finds: Readonly<Record<string, readonly string[]>> = {
    ...market,
    'me-look': LIVE_LANGUAGES.flatMap((code) => [
      LANGUAGES[code].name,
      own?.of(code) ?? '',
      english?.of(code) ?? '',
    ]),
  };
  return pages.map((page) => ({
    ...page,
    finds: [page.finds ?? '', ...(finds[page.key] ?? [])].join(', '),
  }));
}
