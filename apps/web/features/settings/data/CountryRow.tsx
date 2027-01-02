'use client';
import type { CompanyProfile, MarketChoice } from '@raylinea/contracts';
import { type Countries, useChangeMarket, useCountries } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, Dialog, SettingRow, Text, useToast } from '@raylinea/ui';
import { useState } from 'react';
import {
  CountryChoice,
  Failure,
  GeneralRules,
  useCompanyCountry,
  useCountryName,
} from '../../shared';

/** The country, which sets the money, the taxes and the address. It stays from the first paper on. */
export function CountryRow({ company }: { company: CompanyProfile }) {
  const t = useT();
  const [isOpen, setOpen] = useState(false);
  const country = useCompanyCountry(company.countryCode);
  return (
    <SettingRow
      name={t('field.marketCode')}
      about={
        <span className="flex flex-col gap-(--sp-1)">
          <span>
            {company.canChangeMarket
              ? t('settings.countryOpen', { country })
              : t('settings.countryFixed', { country })}
          </span>
          {company.countryCode === null ? null : <GeneralRules countryCode={company.countryCode} />}
        </span>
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
        <NewCountry company={company} onClose={() => setOpen(false)} />
      </Dialog>
    </SettingRow>
  );
}

/** What counts now, for a company that said it itself: one of it may be wrong, and the country right. */
function chosenBy(company: CompanyProfile, startIn: Countries['startIn']): MarketChoice | null {
  const start = company.countryCode === null ? null : startIn(company.countryCode);
  if (start?.own === undefined) return null;
  const { currencyCode, taxName, taxRate } = company;
  const measurementSystem = company.measurementSystem === 'imperial' ? 'imperial' : 'metric';
  return { ...start, own: { ...start.own, currencyCode, taxName, taxRate }, measurementSystem };
}

function NewCountry({ company, onClose }: { company: CompanyProfile; onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const countries = useCountries();
  const nameOf = useCountryName();
  const change = useChangeMarket();
  const [typed, setTyped] = useState<MarketChoice | null | undefined>(undefined);
  const next = typed === undefined ? chosenBy(company, countries.startIn) : typed;
  const code = next?.own?.countryCode ?? next?.marketCode;
  const country = countries.all.find((each) => each.code === code);
  const isNew = code !== (company.countryCode ?? company.marketCode);
  const send = async (): Promise<void> => {
    if (next === null || country === undefined) return;
    const answer = await change.run(next);
    if (answer.kind !== 'done') return;
    onClose();
    toast.say({
      tone: 'success',
      title: isNew ? t('settings.countryDone', { country: nameOf(country) }) : t('save.saved'),
    });
  };
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Text color="secondary">{t('settings.countryWhat')}</Text>
      <CountryChoice
        label={t('field.marketCode')}
        countries={countries}
        value={next}
        onChange={setTyped}
      />
      <Failure of={change.failure} />
      <div className="flex flex-wrap justify-end gap-(--sp-2)">
        <Button variant="secondary" onClick={onClose}>
          {t('save.cancel')}
        </Button>
        <Button
          loading={change.pending}
          disabled={country === undefined || typed === undefined}
          disabledReason={t('settings.countryPlaceholder')}
          onClick={() => void send()}
        >
          {isNew ? t('settings.countryAct') : t('save.changes')}
        </Button>
      </div>
    </div>
  );
}
