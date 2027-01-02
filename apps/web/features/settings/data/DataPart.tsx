'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import { useChangeCompany, useCompany, useKnownMe, useMarketRules } from '@raylinea/data/react';
import { DEVICE_LIMITS, LOG_YEAR_DAYS, LOG_YEARS } from '@raylinea/domain';
import { useReader, useT } from '@raylinea/i18n/react';
import { PageHead, ReadFrame, Select, SettingRow, useToast } from '@raylinea/ui';
import { useRefusal } from '../../shared';
import { CountryRow } from './CountryRow';
import { DeleteCompany } from './DeleteCompany';
import { DownloadRow } from './DownloadRow';

const NO_LIMIT = 'none';

/** The choices, with the one that is set now among them. */
const inOrder = (choices: readonly number[], set: number | null) =>
  [...new Set([...choices, ...(set === null ? [] : [set])])].sort((one, other) => one - other);

/** Who may stay signed in, how long the log remembers, and how the data goes out with its owner. */
export function DataPart() {
  const t = useT();
  const company = useCompany();
  // Everything at once, out of the company or gone: that is for its owner alone.
  const isOwner = useKnownMe()?.member?.isOwner === true;
  return (
    <div>
      <PageHead title={t('settings.data')} />
      <ReadFrame read={company} isNone={() => false} empty={null} failed={t('settings.failed')}>
        {(value) =>
          value === null ? null : (
            <div className="flex flex-col gap-(--sp-12)">
              <div>
                <Limits company={value} />
                <CountryRow company={value} />
                {isOwner ? <DownloadRow /> : null}
              </div>
              {isOwner && value.deletesAt === null ? (
                <DeleteCompany name={value.brandName} />
              ) : null}
            </div>
          )
        }
      </ReadFrame>
    </div>
  );
}

function Limits({ company }: { company: CompanyProfile }) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const change = useChangeCompany();
  const { deviceLimit, logDays, version } = company;
  const logTime = useLogTime();
  const save = async (part: { deviceLimit: number | null } | { logDays: number }) => {
    const answer = await change.run({ version, ...part });
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind === 'done') toast.say({ tone: 'success', title: t('save.saved') });
  };
  const limits = inOrder(DEVICE_LIMITS, deviceLimit);
  const spans = inOrder(
    LOG_YEARS.map((years) => years * LOG_YEAR_DAYS),
    logDays,
  );
  const spanOf = (days: number) =>
    days % LOG_YEAR_DAYS === 0
      ? t('settings.years', { years: days / LOG_YEAR_DAYS })
      : t('settings.days', { days });
  return (
    <>
      <SettingRow name={t('field.deviceLimit')} about={t('settings.deviceLimitWhat')}>
        <Select
          ariaLabel={t('field.deviceLimit')}
          density="functional"
          value={deviceLimit === null ? NO_LIMIT : String(deviceLimit)}
          onChange={(next) => void save({ deviceLimit: next === NO_LIMIT ? null : Number(next) })}
          options={[
            { value: NO_LIMIT, label: t('settings.noLimit') },
            ...limits.map((count) => ({
              value: String(count),
              label: t('settings.devices', { count }),
            })),
          ]}
        />
      </SettingRow>
      <SettingRow name={t('settings.logKept')} about={t('settings.logKeptWhat', { time: logTime })}>
        <Select
          ariaLabel={t('settings.logKept')}
          density="functional"
          value={String(logDays)}
          onChange={(next) => void save({ logDays: Number(next) })}
          options={spans.map((days) => ({ value: String(days), label: spanOf(days) }))}
        />
      </SettingRow>
    </>
  );
}

/** How long the law of the country wants the changes of money and papers kept. */
function useLogTime(): string {
  const { marketWords } = useReader();
  const rules = useMarketRules();
  if (rules.kind !== 'ready') return '';
  const { market, company } = rules.value.pack;
  return marketWords(company.logTime.said, `market.${market}.logTime`);
}
