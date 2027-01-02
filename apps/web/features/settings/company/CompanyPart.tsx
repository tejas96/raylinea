'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import {
  type MarketRules,
  useAccess,
  useCompany,
  useKnownMe,
  useMarketRules,
  useRegistrations,
} from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { PageHead, ReadFrame, Text } from '@raylinea/ui';
import { RecordHistory } from '../../shared';
import { Beside } from '../beside';
import { SavedLine } from '../SavedLine';
import { CompanyAddress, CompanyContact, CompanyNames } from './CompanyFields';
import { CompanyNumbers } from './CompanyNumbers';
import { CompanyPaper } from './CompanyPaper';
import { CompanyTax } from './CompanyTax';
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

/** What changed in the company, with the old value and the new one, for who may see the log. */
function CompanyHistory() {
  const t = useT();
  const id = useKnownMe()?.company?.id;
  if (id === undefined) return null;
  return (
    <section className="flex flex-col gap-(--sp-4)">
      <Text as="h2" variant="heading">
        {t('history.title')}
      </Text>
      <RecordHistory kind="company" id={id} />
    </section>
  );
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
          {company.countryCode === null ? null : (
            <CompanyTax value={value} set={set} countryCode={company.countryCode} />
          )}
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
      {can('log.see') ? <CompanyHistory /> : null}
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
