'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import {
  type MarketRules,
  useAccess,
  useCompany,
  useMarketRules,
  useRegistrations,
} from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { PageHead, ReadFrame } from '@raylinea/ui';
import { Beside } from '../beside';
import { SavedLine } from '../SavedLine';
import { CompanyAddress, CompanyContact, CompanyNames } from './CompanyFields';
import { CompanyNumbers } from './CompanyNumbers';
import { CompanyPaper } from './CompanyPaper';
import { CompanyWays } from './CompanyWays';
import { Registrations } from './Registrations';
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

/** Who keeps the books sees the numbers alone, and who changes the company all of it. */
function CompanyDetails({ company, rules }: CompanyDetailsProps) {
  const { can } = useAccess();
  const { form, wrong } = useCompanyForm(company, rules);
  const registrations = useRegistrations();
  const mayEdit = can('company.edit');
  const { value, set, isResting } = form;
  return (
    <div className="flex flex-col gap-(--sp-12)">
      {mayEdit ? <CompanyNames value={value} set={set} wrong={wrong} /> : null}
      {can('company.numbers') ? (
        <>
          <CompanyNumbers
            value={value}
            set={set}
            rules={rules}
            isResting={isResting}
            mayChangeAddress={mayEdit}
          />
          <Registrations rules={rules} />
        </>
      ) : null}
      {mayEdit ? (
        <>
          <CompanyAddress value={value} set={set} rules={rules} isResting={isResting} />
          <CompanyContact value={value} set={set} wrong={wrong} />
          <CompanyWays value={value} set={set} rules={rules} />
        </>
      ) : null}
      <SavedLine of={form} isWrong={wrong.length > 0} last={company} step="company.address" />
      <Beside>
        <CompanyPaper
          company={{ ...company, ...value, answeredDoubts: [] }}
          registrations={registrations.kind === 'ready' ? registrations.value : []}
          rules={rules}
        />
      </Beside>
    </div>
  );
}
