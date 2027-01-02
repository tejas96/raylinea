'use client';
import type { MarketRules } from '@raylinea/data/react';
import type { AddressPart } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Combobox, Input } from '@raylinea/ui';
import { useRegions } from '../../shared';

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
  const regions = useRegions();
  const { market, address } = rules.pack;
  const problems = isResting ? rules.addressProblems(value) : [];
  // A form of free lines: each is typed as wide as it is printed.
  const isOfLines = address.printed.length === address.parts.length;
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
    <div className="grid grid-cols-1 gap-(--sp-4) md:grid-cols-2">
      {address.parts
        .filter(({ isAsked }) => isAsked)
        .map((part, at) => (
          <div key={part.name} className={at === 0 || isOfLines ? 'md:col-span-2' : undefined}>
            {part.kind === 'region' ? (
              <Combobox
                label={nameOf(part)}
                value={regions.options.find((each) => each.value === value[part.name]) ?? null}
                onChange={(region) => set(part.name, region?.value ?? '')}
                placeholder={t('settings.regionPlaceholder')}
                options={regions.options}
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
