'use client';
import type { MarketChoice } from '@raylinea/contracts';
import type { Countries } from '@raylinea/data/react';
import { MEASUREMENT_SYSTEMS } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Combobox, MarketSample, SegmentedControl } from '@raylinea/ui';
import { useMemo } from 'react';
import { DateFormSelect } from './DateFormSelect';
import { GeneralRules } from './GeneralRules';
import { TaxFields } from './TaxFields';
import { useWorldNames } from './use-country-name';

interface OwnFieldsProps {
  readonly countries: Countries;
  readonly choice: MarketChoice;
  readonly own: NonNullable<MarketChoice['own']>;
  readonly onChange: (choice: MarketChoice) => void;
}

/** What a list of the country would answer, each with what is usual there. */
export function OwnFields({ countries, choice, own, onChange }: OwnFieldsProps) {
  const { t } = useReader();
  const names = useWorldNames();
  const formats = countries.formatsOf(choice);
  const set = (part: Partial<typeof own>) => onChange({ ...choice, own: { ...own, ...part } });
  const currencies = useMemo(
    () => countries.currencies.map((code) => ({ value: code, label: names.currency(code) })),
    [countries.currencies, names],
  );
  if (formats === null) return null;
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <GeneralRules countryCode={own.countryCode} />
      <Combobox
        label={t('field.currencyCode')}
        placeholder={t('country.currencyType')}
        canClear={false}
        value={currencies.find(({ value }) => value === own.currencyCode) ?? null}
        onChange={(next) => {
          if (next !== null) set({ currencyCode: next.value });
        }}
        options={currencies}
      />
      <MarketSample market={formats}>
        <TaxFields value={own} onChange={set} />
      </MarketSample>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-(--sp-3)">
        <DateFormSelect
          value={own.dateForm}
          onChange={(dateForm) => set({ dateForm })}
          formats={formats}
        />
        <SegmentedControl
          label={t('field.measurementSystem')}
          value={choice.measurementSystem ?? MEASUREMENT_SYSTEMS[0]}
          onChange={(measurementSystem) => onChange({ ...choice, measurementSystem })}
          options={MEASUREMENT_SYSTEMS.map((each) => ({ value: each, label: t(`units.${each}`) }))}
        />
      </div>
    </div>
  );
}
