'use client';
import type { LeadRules } from '@raylinea/contracts';
import { useAccess, useDataRequests, useLeadRules } from '@raylinea/data/react';
import { KEEP_TIMES } from '@raylinea/domain';
import { PageHead, ReadFrame, SegmentedControl, Select, SettingRow, Text } from '@raylinea/ui';
import { useState } from 'react';
import { AppLink, DataCase, useMoment } from '../../shared';
import { useRule } from '../rules/use-rule';
import { useT } from './words';

const FOR_EVER = 'ever';
const SHOWN = ['open', 'all'] as const;

/** What a company owes the people whose data it has: not too long, and an answer in time. */
export function PrivacyPart() {
  const t = useT();
  const { can } = useAccess();
  const rules = useLeadRules();
  return (
    <div>
      <PageHead title={t('privacy.title')} lead={t('privacy.what')} />
      {can('lead.editBoards') ? (
        <ReadFrame read={rules} isNone={() => false} empty={null} failed={t('settings.failed')}>
          {(value) => (value === null ? null : <Kept rules={value} />)}
        </ReadFrame>
      ) : null}
      {can('lead.delete') ? <Requests /> : null}
    </div>
  );
}

function Kept({ rules }: { readonly rules: LeadRules }) {
  const t = useT();
  const save = useRule(rules);
  const { dayOf } = useMoment();
  const { keepMonths, keepMost, clearing } = rules;
  const offered = [...new Set([...KEEP_TIMES, ...(keepMonths === null ? [] : [keepMonths])])]
    .filter((months) => keepMost === null || months <= keepMost)
    .sort((one, other) => one - other);
  return (
    <SettingRow
      name={t('privacy.keep')}
      about={
        <span className="flex flex-col gap-(--sp-1)">
          <span>{t('privacy.keepWhat')}</span>
          {keepMost === null ? null : <span>{t('privacy.keepMost', { months: keepMost })}</span>}
          {clearing === null || clearing.count === 0 ? null : (
            <span>{t('privacy.next', { count: clearing.count, day: dayOf(clearing.from) })}</span>
          )}
        </span>
      }
    >
      <Select
        ariaLabel={t('privacy.keep')}
        density="functional"
        value={keepMonths === null ? FOR_EVER : String(keepMonths)}
        onChange={(next) => save({ keepMonths: next === FOR_EVER ? null : Number(next) })}
        options={[
          ...offered.map((months) => ({
            value: String(months),
            label: t('privacy.months', { months }),
          })),
          { value: FOR_EVER, label: t('privacy.never') },
        ]}
      />
    </SettingRow>
  );
}

function Requests() {
  const t = useT();
  const [only, setOnly] = useState<(typeof SHOWN)[number]>('open');
  const read = useDataRequests({ only });
  return (
    <section className="flex flex-col gap-(--sp-4) pt-(--sp-12)">
      <div className="flex flex-wrap items-center justify-between gap-(--sp-3)">
        <Text variant="heading" as="h2">
          {t('privacy.requests')}
        </Text>
        <SegmentedControl
          ariaLabel={t('privacy.requests')}
          value={only}
          onChange={setOnly}
          options={SHOWN.map((each) => ({ value: each, label: t(`privacy.only.${each}`) }))}
        />
      </div>
      {read.kind === 'empty' ? (
        <Text color="secondary">
          {only === 'open' ? t('privacy.noRequests') : t('privacy.noneEver')}
        </Text>
      ) : null}
      {read.kind === 'ready' ? (
        <ul className="flex flex-col gap-(--sp-6)">
          {read.value.map((each) => (
            <li key={each.id} className="flex flex-col gap-(--sp-2)">
              <AppLink href={`/customers/${each.customerId}`}>{each.customerName}</AppLink>
              <ul>
                <DataCase of={each} />
              </ul>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
