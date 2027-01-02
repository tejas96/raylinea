'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import { type MarketRules, useCompany, useMarketRules } from '@raylinea/data/react';
import { COMPANY_NAME_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Input, PageHead, PhoneField, ReadFrame } from '@raylinea/ui';
import { Beside } from '../beside';
import { SavedLine } from '../SavedLine';
import { AddressFields } from './AddressFields';
import { CompanyPaper } from './CompanyPaper';
import { CompanyWays } from './CompanyWays';
import { FormSection } from './FormSection';
import { OfficialNumbers } from './OfficialNumbers';
import { useCompanyForm } from './use-company-form';

/** What stands on every paper of the company. */
export function CompanyPart() {
  const t = useT();
  const company = useCompany();
  const rules = useMarketRules();
  return (
    <div>
      <PageHead title={t('settings.company')} lead={t('settings.companyWhat')} />
      <ReadFrame read={company} isNone={() => false} empty={null} failed={t('settings.failed')}>
        {(value) =>
          value === null || rules.kind !== 'ready' ? null : (
            <CompanyDetails company={value} rules={rules.value} />
          )
        }
      </ReadFrame>
    </div>
  );
}

interface CompanyDetailsProps {
  readonly company: CompanyProfile;
  readonly rules: MarketRules;
}

function CompanyDetails({ company, rules }: CompanyDetailsProps) {
  const t = useT();
  const { form, wrong } = useCompanyForm(company, rules);
  const { value, set } = form;
  const { pack } = rules;
  return (
    <div className="flex flex-col gap-(--sp-12)">
      <FormSection name={t('settings.name')}>
        <Input
          label={t('field.brandName')}
          autoComplete="organization"
          maxLength={COMPANY_NAME_MAX}
          value={value.brandName}
          onChange={(brandName) => set({ brandName })}
          error={wrong.includes('brandName') ? t('settings.nameMissing') : undefined}
        />
        <Input
          label={t('field.legalName')}
          maxLength={COMPANY_NAME_MAX}
          value={value.legalName}
          onChange={(legalName) => set({ legalName })}
          helper={t('settings.legalNameWhat')}
        />
      </FormSection>
      <FormSection name={t('field.address')}>
        <AddressFields
          value={value.address}
          onChange={(address) => set({ address })}
          rules={rules}
          isResting={form.isResting}
        />
      </FormSection>
      <FormSection name={t('settings.officialNumbers')}>
        <OfficialNumbers
          specs={pack.tax.registrationTypes}
          value={value.taxRegistrations}
          onChange={(taxRegistrations) => set({ taxRegistrations })}
          rules={rules}
          isResting={form.isResting}
        />
        <OfficialNumbers
          specs={pack.identity.companyNumbers}
          value={value.companyNumbers}
          onChange={(companyNumbers) => set({ companyNumbers })}
          rules={rules}
          isResting={form.isResting}
        />
      </FormSection>
      <FormSection name={t('settings.contact')}>
        <PhoneField
          label={t('field.phoneE164')}
          value={value.phoneE164 ?? undefined}
          onChange={(phone) => set({ phoneE164: phone === '' ? null : phone })}
          error={wrong.includes('phoneE164') ? t('me.phoneUnread') : undefined}
        />
        <Input
          label={t('field.email')}
          type="email"
          value={value.email}
          onChange={(email) => set({ email })}
          error={wrong.includes('email') ? t('me.emailUnread') : undefined}
        />
        <Input
          label={t('field.website')}
          type="url"
          value={value.website}
          onChange={(website) => set({ website })}
          error={wrong.includes('website') ? t('settings.websiteUnread') : undefined}
        />
      </FormSection>
      <CompanyWays value={value} set={set} rules={rules} />
      <SavedLine of={form} isWrong={wrong.length > 0} last={company} />
      <Beside>
        <CompanyPaper company={{ ...company, ...value }} rules={rules} />
      </Beside>
    </div>
  );
}
