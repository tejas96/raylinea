'use client';
import type { LeadRules } from '@raylinea/contracts';
import { useLeadRules } from '@raylinea/data/react';
import { ANSWER_TIMES, FOLLOW_UP_TIMES, MORNING } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { PageHead, ReadFrame, Select, SettingRow, useFormat } from '@raylinea/ui';
import { useLanguageName } from '../../shared';
import { GivesOut } from './GivesOut';
import { Hours } from './Hours';
import { useRule } from './use-rule';
import { useT } from './words';

const HOUR = 60;
const OFF = 'off';
const BY_REGION = 'region';

/** What happens to a new lead by itself: who gets it, how soon somebody answers, in which hours. */
export function RulesPart() {
  const t = useT();
  const rules = useLeadRules();
  return (
    <div>
      <PageHead title={t('leadSet.rules')} lead={t('leadSet.rulesWhat')} />
      <ReadFrame read={rules} isNone={() => false} empty={null} failed={t('settings.failed')}>
        {(value) =>
          value === null ? null : (
            <div>
              <GivesOut rules={value} />
              <Hours rules={value} />
              <Times rules={value} />
            </div>
          )
        }
      </ReadFrame>
    </div>
  );
}

const withOwn = (offered: readonly number[], now: number | null) =>
  [...new Set([...offered, ...(now === null ? [] : [now])])].sort((one, other) => one - other);

function Times({ rules }: { readonly rules: LeadRules }) {
  const t = useT();
  const save = useRule(rules);
  const { languages } = useReader();
  const nameOf = useLanguageName();
  const format = useFormat();
  const { answerMinutes, followUpDays, language } = rules;
  const timeOf = (minutes: number) =>
    minutes % HOUR === 0
      ? t('leadSet.hours', { hours: minutes / HOUR })
      : t('leadSet.minutes', { minutes });
  return (
    <>
      <SettingRow name={t('leadSet.answer')} about={t('leadSet.answerWhat')}>
        <Select
          ariaLabel={t('leadSet.answer')}
          density="functional"
          value={String(answerMinutes)}
          onChange={(next) => save({ answerMinutes: Number(next) })}
          options={withOwn(ANSWER_TIMES, answerMinutes).map((minutes) => ({
            value: String(minutes),
            label: timeOf(minutes),
          }))}
        />
      </SettingRow>
      <SettingRow
        name={t('leadSet.followUp')}
        about={t('leadSet.followUpWhat', { time: format.time(MORNING) })}
      >
        <Select
          ariaLabel={t('leadSet.followUp')}
          density="functional"
          value={followUpDays === null ? OFF : String(followUpDays)}
          onChange={(next) => save({ followUpDays: next === OFF ? null : Number(next) })}
          options={[
            ...withOwn(FOLLOW_UP_TIMES, followUpDays).map((days) => ({
              value: String(days),
              label: t('leadSet.afterDays', { days }),
            })),
            { value: OFF, label: t('leadSet.noFollowUp') },
          ]}
        />
      </SettingRow>
      <SettingRow name={t('leadSet.language')} about={t('leadSet.languageWhat')}>
        <Select
          ariaLabel={t('leadSet.language')}
          density="functional"
          value={language ?? BY_REGION}
          onChange={(next) => save({ language: languages.find((each) => each === next) ?? null })}
          options={[
            { value: BY_REGION, label: t('leadSet.byRegion') },
            ...languages.map((each) => ({ value: each, label: nameOf(each) })),
          ]}
        />
      </SettingRow>
    </>
  );
}
