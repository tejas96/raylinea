'use client';
import { useMarketOf } from '@raylinea/data/react';
import type { MarketPack } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { createFormat, Text } from '@raylinea/ui';

/** An amount that shows how a country groups its digits. */
const SAMPLE = 125_000;

/** What the chosen country decides, with its own money, tax and date as examples. */
export function CountrySets({ marketCode }: { marketCode: string | null }) {
  const { t } = useReader();
  const pack = useMarketOf(marketCode);
  return (
    <Text variant="field-helper" color="secondary">
      {pack.kind === 'ready' && marketCode !== null ? (
        <Sets marketCode={marketCode} pack={pack.value} />
      ) : (
        t('door.countryWhy')
      )}
    </Text>
  );
}

function Sets({ marketCode, pack }: { marketCode: string; pack: MarketPack }) {
  const { t, language, marketWords } = useReader();
  const format = createFormat(pack.formats, language);
  const { taxName } = pack.terms;
  return t('door.countrySets', {
    money: format.moneyPlain(SAMPLE),
    tax: taxName === undefined ? '' : marketWords(taxName, `market.${marketCode}.term.taxName`),
    date: format.date(new Date()),
  });
}
