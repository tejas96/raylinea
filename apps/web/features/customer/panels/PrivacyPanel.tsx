'use client';
import { useAccess, useDataRequestActs, useDataRequests } from '@raylinea/data/react';
import { CONSENT_WAYS, type ConsentWay, DATA_REQUESTS, type DataRequest } from '@raylinea/domain';
import { Button, Select, SidePanel, Text, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { DataCase, Failure, useCheck } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';
import { KeptOfPerson } from './KeptOfPerson';

interface PrivacyPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** What a customer asks about their own data, the day by which the law wants an answer, and what is kept. */
export function PrivacyPanel({ open, onClose }: PrivacyPanelProps) {
  const t = useT();
  const { can } = useAccess();
  const mayAnswer = can('lead.delete');
  const { customer } = useCustomerPage();
  const cases = useDataRequests({
    customerId: customer.id,
    only: 'all',
    enabled: open && mayAnswer,
  });
  return (
    <SidePanel open={open} onClose={onClose} title={t('customer.privacy')}>
      <div className="flex flex-col gap-(--sp-6)">
        <WriteDown />
        {cases.kind === 'ready' && cases.value.length > 0 ? (
          <ul className="flex flex-col gap-(--sp-4)">
            {cases.value.map((each) => (
              <DataCase key={each.id} of={each} />
            ))}
          </ul>
        ) : null}
        {mayAnswer && open ? <KeptOfPerson onGone={onClose} /> : null}
      </div>
    </SidePanel>
  );
}

/** They asked: from this day the clock of their country runs. */
function WriteDown() {
  const t = useT();
  const toast = useToast();
  const { customer } = useCustomerPage();
  const { ask } = useDataRequestActs();
  const [kind, setKind] = useState<DataRequest | null>(null);
  const [way, setWay] = useState<ConsentWay | null>(null);
  const check = useCheck<'way'>();
  const write = async () => {
    if (!check.passes([['way', way === null ? t('customer.wayMissing') : null]])) return;
    if (kind === null || way === null) return;
    const answer = await ask.run({ id: customer.id, kind, way });
    if (answer.kind !== 'done') return;
    setKind(null);
    setWay(null);
    toast.say({ tone: 'success', title: t('customer.isAsked') });
  };
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Select
        label={t('customer.theyAsk')}
        placeholder={t('customer.theyAskPlaceholder')}
        value={kind ?? undefined}
        onChange={(next) => setKind(DATA_REQUESTS.find((each) => each === next) ?? null)}
        options={DATA_REQUESTS.map((each) => ({ value: each, label: t(`dataRequest.${each}`) }))}
      />
      {kind === null ? null : (
        <>
          <Select
            label={t('customer.howAsked')}
            value={way ?? undefined}
            error={check.errorOf('way')}
            onChange={(next) => {
              check.forget('way');
              setWay(CONSENT_WAYS.find((each) => each === next) ?? null);
            }}
            options={CONSENT_WAYS.map((each) => ({ value: each, label: t(`consentWay.${each}`) }))}
          />
          <Failure of={ask.failure} />
          <Button loading={ask.pending} onClick={() => void write()}>
            {t('customer.writeAsked')}
          </Button>
        </>
      )}
      <Text color="secondary">{t('customer.askedWhat')}</Text>
    </div>
  );
}
