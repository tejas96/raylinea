'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import { type MarketRules, useAccess, useCompany, useMarketRules } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { ReadFrame, SidePanel } from '@raylinea/ui';
import { AppLink, useLeave } from '../../shared';
import { SavedLine } from '../SavedLine';
import { CompanyAddress } from './CompanyFields';
import { TaxNumber } from './CompanyNumbers';
import { useCompanyForm } from './use-company-form';

interface AddressPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** The address and the tax number, saved as they are typed. The page of the company has all the rest. */
export function AddressPanel({ open, onClose }: AddressPanelProps) {
  const t = useT();
  const { leave } = useLeave();
  const company = useCompany({ enabled: open });
  const rules = useMarketRules();
  const title = t('settings.addressAndTax');
  const close = () => leave(onClose);
  if (company.kind === 'ready' && rules.kind === 'ready') {
    return (
      <Fields {...{ open, title, company: company.value, rules: rules.value, onClose: close }} />
    );
  }
  return (
    <SidePanel open={open} onClose={close} title={title}>
      <ReadFrame read={company} isNone={() => false} empty={null} failed={t('settings.failed')}>
        {() => null}
      </ReadFrame>
    </SidePanel>
  );
}

interface FieldsProps extends AddressPanelProps {
  readonly title: ReturnType<ReturnType<typeof useT>>;
  readonly company: CompanyProfile;
  readonly rules: MarketRules;
}

function Fields({ open, title, company, rules, onClose }: FieldsProps) {
  const t = useT();
  const { can } = useAccess();
  const { form, wrong } = useCompanyForm(company, rules);
  const { value, set, isResting } = form;
  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <SavedLine
          of={form}
          isWrong={wrong.length > 0}
          last={company}
          step="company.address"
          isOver
        />
      }
    >
      <div className="flex flex-col gap-(--sp-6)">
        {can('company.numbers') ? (
          <TaxNumber value={value} set={set} rules={rules} isResting={isResting} mayChangeAddress />
        ) : null}
        <CompanyAddress value={value} set={set} rules={rules} isResting={isResting} />
        <AppLink href="/settings/company" onLeave={onClose}>
          {t('settings.allOfCompany')}
        </AppLink>
      </div>
    </SidePanel>
  );
}
