'use client';
import type { MarketRules } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import { Checkbox, Text, TextAct } from '@raylinea/ui';
import { useRegions } from '../../shared';
import { FormSection } from './FormSection';
import { NumberDoubts } from './NumberDoubts';
import { OfficialNumbers } from './OfficialNumbers';
import type { CompanyForm } from './use-company-form';
import { useToldNumbers } from './use-told-numbers';

interface CompanyNumbersProps {
  readonly value: CompanyForm;
  readonly set: (part: Partial<CompanyForm>) => void;
  readonly rules: MarketRules;
  readonly isResting: boolean;
  readonly mayChangeAddress: boolean;
}

const doubtsIn =
  ({ isResting, ...rest }: CompanyNumbersProps) =>
  (of: string) =>
    isResting ? <NumberDoubts {...rest} of={of} /> : null;

/** The tax number, and what it says by itself. */
export function TaxNumber({ value, set, rules, isResting, mayChangeAddress }: CompanyNumbersProps) {
  const { t } = useReader();
  const { told, setTax } = useToldNumbers({ value, set, rules, mayChangeAddress });
  const hasTaxNumber = Object.values(value.taxRegistrations).some((number) => number.trim() !== '');
  return (
    <div className="flex flex-col gap-(--sp-2)">
      <div className="flex flex-col gap-(--sp-4)">
        <OfficialNumbers
          specs={rules.pack.tax.registrationTypes}
          value={value.taxRegistrations}
          onChange={setTax}
          rules={rules}
          isResting={isResting}
          isFirst
          under={doubtsIn({ value, set, rules, isResting, mayChangeAddress })}
        />
      </div>
      <ToldLine told={told} value={value} set={set} rules={rules} />
      {hasTaxNumber ? null : (
        <Checkbox
          label={t('settings.noTaxNumber')}
          checked={value.hasNoTaxNumber}
          onChange={(hasNoTaxNumber) => set({ hasNoTaxNumber })}
        />
      )}
    </div>
  );
}

/** The numbers that offices gave the company. The tax number comes first, because others stand in it. */
export function CompanyNumbers(props: CompanyNumbersProps) {
  const { value, set, rules, isResting } = props;
  const { t } = useReader();
  return (
    <FormSection name={t('settings.officialNumbers')}>
      <TaxNumber {...props} />
      <OfficialNumbers
        specs={rules.pack.identity.companyNumbers}
        value={value.companyNumbers}
        onChange={(companyNumbers) => set({ companyNumbers })}
        rules={rules}
        isResting={isResting}
        under={doubtsIn(props)}
      />
    </FormSection>
  );
}

/**
 * "A company in Maharashtra": what the number says of its holder, so a wrong one is seen at once. What it
 * holds and is not written down yet, such as a PAN of before, goes in with one press.
 */
function ToldLine({
  told,
  value,
  set,
  rules,
}: {
  readonly told: ReturnType<MarketRules['toldByNumbers']>;
  readonly value: CompanyForm;
  readonly set: CompanyNumbersProps['set'];
  readonly rules: MarketRules;
}) {
  const { t, marketWords } = useReader();
  const { nameOf } = useRegions();
  if (told.region === null || told.holder === null) return null;
  const { type, sign, label } = told.holder;
  const missing = rules.pack.identity.companyNumbers.filter(
    (spec) => spec.type in told.numbers && !value.companyNumbers[spec.type]?.trim(),
  );
  return (
    <Text color="secondary">
      {t('settings.toldByNumber', {
        holder: marketWords(label, `market.${type}.holder.${sign}`),
        region: nameOf(told.region),
      })}{' '}
      {missing.length === 0 ? null : (
        <TextAct
          onPress={() => set({ companyNumbers: { ...value.companyNumbers, ...told.numbers } })}
        >
          {t('settings.toldFill', {
            names: missing
              .map(({ type: kind, name }) => marketWords(name, `market.${kind}.name`))
              .join(', '),
          })}
        </TextAct>
      )}
    </Text>
  );
}
