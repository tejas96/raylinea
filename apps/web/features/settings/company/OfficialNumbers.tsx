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
}

/** The numbers that the country gives a company. Each is checked by the country's own rule as it is typed. */
export function OfficialNumbers({
  specs,
  value,
  onChange,
  rules,
  isResting,
}: OfficialNumbersProps) {
  const { t, marketWords } = useReader();
  return specs.map((spec) => {
    const typed = value[spec.type] ?? '';
    const format = marketWords(spec.format, `market.${spec.type}.format`);
    const check = typed.trim() === '' || !isResting ? null : rules.checkNumber(spec, typed);
    const said = { malformed: format, wrongCheck: t('settings.numberWrong') } as const;
    return (
      <Input
        key={spec.type}
        label={marketWords(spec.name, `market.${spec.type}.name`)}
        type="handle"
        value={typed}
        onChange={(next) => onChange({ ...value, [spec.type]: next })}
        helper={format}
        error={check === null || check.ok ? undefined : said[check.reason]}
      />
    );
  });
}
