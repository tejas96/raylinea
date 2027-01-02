'use client';
import type { MarketChoice, TranslatedText } from '@raylinea/contracts';
import type { Countries } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import { AnimatePresence, Combobox, type ComboboxOption, Unfold, whenSpare } from '@raylinea/ui';
import dynamic from 'next/dynamic';
import { useEffect, useMemo } from 'react';
import { nextTurn } from '../next-turn';
import { useCountryName } from './use-country-name';

/** Most companies are in a country with a list of ours and never see these, so they come after the page. */
const ownFields = () => import('./OwnFields').then((file) => file.OwnFields);
const OwnFields = dynamic(() => nextTurn(ownFields()));

interface CountryChoiceProps {
  readonly countries: Countries;
  readonly value: MarketChoice | null;
  readonly onChange: (choice: MarketChoice | null) => void;
  readonly label: TranslatedText;
  readonly error?: TranslatedText | undefined;
  readonly focusRequest?: number | undefined;
}

/** The names in the order of the reader's language, and the countries that we know best in front. */
function useCountryOptions({ all }: Countries): readonly ComboboxOption[] {
  const { language } = useReader();
  const nameOf = useCountryName();
  return useMemo(() => {
    const collator = new Intl.Collator(language);
    const option = (country: Countries['all'][number]) => ({
      value: country.code,
      label: nameOf(country),
      isGeneral: country.market.isGeneral,
    });
    return all
      .map(option)
      .sort(
        (one, other) =>
          Number(one.isGeneral) - Number(other.isGeneral) ||
          collator.compare(one.label, other.label),
      );
  }, [all, language, nameOf]);
}

/**
 * The country of a company. One without a list of ours brings the questions that the list would answer,
 * each with what is usual there, so most people only look.
 */
export function CountryChoice({ countries, value, onChange, ...field }: CountryChoiceProps) {
  const { t } = useReader();
  const options = useCountryOptions(countries);
  const code = value?.own?.countryCode ?? value?.marketCode;
  useEffect(() => whenSpare(() => void ownFields().catch(() => undefined)), []);
  return (
    <div>
      <Combobox
        {...field}
        placeholder={t('door.chooseCountry')}
        value={options.find((option) => option.value === code) ?? null}
        onChange={(next) => onChange(next === null ? null : countries.startIn(next.value))}
        options={options}
      />
      <AnimatePresence initial={false}>
        {value?.own === undefined ? null : (
          <Unfold key="own">
            <div className="pt-(--sp-4)">
              <OwnFields countries={countries} choice={value} own={value.own} onChange={onChange} />
            </div>
          </Unfold>
        )}
      </AnimatePresence>
    </div>
  );
}
