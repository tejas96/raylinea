'use client';
import { useT } from '@raylinea/i18n/react';
import { GeneralRules, TaxFields } from '../../shared';
import { FormSection } from './FormSection';
import type { CompanyForm } from './use-company-form';

interface CompanyTaxProps {
  readonly value: CompanyForm;
  readonly set: (part: Partial<CompanyForm>) => void;
  readonly countryCode: string;
}

/** The tax of a company whose country has no list of ours: its own words and its own rate. */
export function CompanyTax({ value, set, countryCode }: CompanyTaxProps) {
  const t = useT();
  return (
    <FormSection name={t('settings.tax')}>
      <GeneralRules countryCode={countryCode} />
      <TaxFields value={value} onChange={set} />
    </FormSection>
  );
}
