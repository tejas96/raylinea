'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import { useCompany, useKnownMe } from '@raylinea/data/react';
import { DEVICE_LIMITS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { PageHead, ReadFrame, Select, SettingRow } from '@raylinea/ui';
import { CountryRow } from './CountryRow';
import { DeleteCompany } from './DeleteCompany';
import { DownloadRow } from './DownloadRow';
import { LogKept } from './LogKept';
import { useSaveLimit } from './use-save-limit';

const NO_LIMIT = 'none';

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
                <DeviceLimit company={value} />
                <LogKept company={value} mayChange={isOwner} />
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

function DeviceLimit({ company }: { company: CompanyProfile }) {
  const t = useT();
  const save = useSaveLimit(company);
  const { deviceLimit } = company;
  const limits = [...new Set([...DEVICE_LIMITS, ...(deviceLimit === null ? [] : [deviceLimit])])];
  return (
    <SettingRow name={t('field.deviceLimit')} about={t('settings.deviceLimitWhat')}>
      <Select
        ariaLabel={t('field.deviceLimit')}
        density="functional"
        value={deviceLimit === null ? NO_LIMIT : String(deviceLimit)}
        onChange={(next) => void save({ deviceLimit: next === NO_LIMIT ? null : Number(next) })}
        options={[
          { value: NO_LIMIT, label: t('settings.noLimit') },
          ...limits
            .sort((one, other) => one - other)
            .map((count) => ({ value: String(count), label: t('settings.devices', { count }) })),
        ]}
      />
    </SettingRow>
  );
}
