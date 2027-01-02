'use client';
import type { MarketRules } from '@raylinea/data/react';
import type { AddressPart } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Combobox, Input } from '@raylinea/ui';

type Address = Readonly<Record<string, string>>;

interface AddressFieldsProps {
  readonly value: Address;
  readonly onChange: (address: Address) => void;
  readonly rules: MarketRules;
  /** The person stopped typing, so what is wrong may be said. */
  readonly isResting: boolean;
}

/** An address by the form of the company's country: its parts, in the order people write them there. */
export function AddressFields({ value, onChange, rules, isResting }: AddressFieldsProps) {
  const { t, marketWords } = useReader();
  const { market, address } = rules.pack;
  const problems = isResting ? rules.addressProblems(value) : [];
  const set = (part: string, typed: string) => onChange({ ...value, [part]: typed });
  const nameOf = ({ name, label, isRequired }: AddressPart) => {
    const said = marketWords(label, `market.${market}.address.${name}`);
    return isRequired ? said : t('settings.mayBeEmpty', { name: said });
  };
  const errorOf = ({ name, format }: AddressPart) => {
    if (!problems.some(({ part }) => part === name)) return undefined;
    return format === null
      ? t('settings.partUnread')
      : marketWords(format, `market.${market}.address.${name}.format`);
  };
  return (
    <div className="grid grid-cols-1 gap-(--sp-4) sm:grid-cols-2">
      {address.parts
        .filter(({ isAsked }) => isAsked)
        .map((part, at) => (
          <div key={part.name} className={at === 0 ? 'sm:col-span-2' : undefined}>
            {part.kind === 'region' ? (
              <Combobox
                label={nameOf(part)}
                value={regionOf(value[part.name], address.regions)}
                onChange={(region) => set(part.name, region?.value ?? '')}
                placeholder={t('settings.regionPlaceholder')}
                options={address.regions.map(({ code, name }) => ({ value: code, label: name }))}
              />
            ) : (
              <Input
                label={nameOf(part)}
                placeholder={part.example}
                inputMode={part.isDigits ? 'tel' : undefined}
                value={value[part.name] ?? ''}
                onChange={(typed) => set(part.name, typed)}
                error={errorOf(part)}
              />
            )}
          </div>
        ))}
    </div>
  );
}

function regionOf(code: string | undefined, regions: MarketRules['pack']['address']['regions']) {
  const region = regions.find((each) => each.code === code);
  return region === undefined ? null : { value: region.code, label: region.name };
}
