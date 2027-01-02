'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import { useChangeMarket, useMarkets } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import {
  Button,
  Combobox,
  type ComboboxOption,
  Dialog,
  SettingRow,
  Text,
  useToast,
} from '@raylinea/ui';
import { useState } from 'react';
import { Failure, useMarketName } from '../../shared';

/** The country, which sets the money, the taxes and the address. It stays from the first paper on. */
export function CountryRow({ company }: { company: CompanyProfile }) {
  const t = useT();
  const toast = useToast();
  const markets = useMarkets();
  const nameOf = useMarketName();
  const change = useChangeMarket();
  const [isOpen, setOpen] = useState(false);
  const [next, setNext] = useState<ComboboxOption | null>(null);
  const all = markets.kind === 'ready' ? markets.value : [];
  const own = all.find(({ marketCode }) => marketCode === company.marketCode);
  const others = all.filter((market) => market !== own);
  const send = async (): Promise<void> => {
    if (next === null) return;
    const answer = await change.run(next.value);
    if (answer.kind !== 'done') return;
    setOpen(false);
    toast.say({ tone: 'success', title: t('settings.countryDone', { country: next.label }) });
  };
  return (
    <SettingRow
      name={t('field.marketCode')}
      about={
        company.canChangeMarket
          ? t('settings.countryOpen', { country: own === undefined ? '' : nameOf(own) })
          : t('settings.countryFixed', { country: own === undefined ? '' : nameOf(own) })
      }
    >
      {company.canChangeMarket ? (
        <Button
          size="sm"
          variant="secondary"
          spokenName={t('me.changeOf', { name: t('field.marketCode') })}
          onClick={() => setOpen(true)}
        >
          {t('me.change')}
        </Button>
      ) : null}
      <Dialog open={isOpen} onClose={() => setOpen(false)} title={t('settings.countryNew')}>
        <div className="flex flex-col gap-(--sp-4)">
          <Text color="secondary">{t('settings.countryWhat')}</Text>
          <Combobox
            label={t('field.marketCode')}
            placeholder={t('settings.countryPlaceholder')}
            value={next}
            onChange={setNext}
            options={others.map((market) => ({
              value: market.marketCode,
              label: nameOf(market),
            }))}
          />
          <Failure of={change.failure} />
          <div className="flex flex-wrap justify-end gap-(--sp-2)">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t('save.cancel')}
            </Button>
            <Button
              loading={change.pending}
              disabled={next === null}
              disabledReason={t('settings.countryPlaceholder')}
              onClick={() => void send()}
            >
              {t('settings.countryAct')}
            </Button>
          </div>
        </div>
      </Dialog>
    </SettingRow>
  );
}
