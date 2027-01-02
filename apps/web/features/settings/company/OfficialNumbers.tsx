'use client';
import type { MarketRules } from '@raylinea/data/react';
import type { OfficialNumber } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Input } from '@raylinea/ui';

type Values = Readonly<Record<string, string>>;

interface OfficialNumbersProps {
  readonly specs: readonly OfficialNumber[];
  readonly value: Values;
  readonly onChange: (value: Values) => void;
  readonly rules: MarketRules;
  readonly isResting: boolean;
  /** The first of them is the one that a company nearly always has. The others say that they may be empty. */
  readonly isFirst?: boolean;
}

/** The numbers that the country gives a company. Each is checked by the country's own rule as it is typed. */
export function OfficialNumbers({
  specs,
  value,
  onChange,
  rules,
  isResting,
  isFirst = false,
}: OfficialNumbersProps) {
  const { t, marketWords } = useReader();
  const errorOf = (spec: OfficialNumber, typed: string, name: string) => {
    const check = typed.trim() === '' || !isResting ? null : rules.checkNumber(spec, typed);
    if (check === null || check.ok) return undefined;
    if (check.reason === 'wrongCheck') return t('settings.numberWrong');
    return check.typedSigns === null || spec.signs === null
      ? marketWords(spec.format, `market.${spec.type}.format`)
      : t('settings.numberSigns', { count: check.typedSigns, name, right: String(spec.signs) });
  };
  return specs.map((spec, at) => {
    const typed = value[spec.type] ?? '';
    const name = marketWords(spec.name, `market.${spec.type}.name`);
    return (
      <Input
        key={spec.type}
        label={isFirst && at === 0 ? name : t('settings.mayBeEmpty', { name })}
        type={spec.isText ? 'text' : 'handle'}
        value={typed}
        onChange={(next) => onChange({ ...value, [spec.type]: next })}
        helper={marketWords(spec.format, `market.${spec.type}.format`)}
        error={errorOf(spec, typed, name)}
      />
    );
  });
}
