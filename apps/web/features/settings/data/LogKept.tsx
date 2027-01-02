'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import { LOG_DAYS_MAX, LOG_DAYS_MIN, LOG_YEAR_DAYS, LOG_YEARS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Dialog, NumberField, Select, SettingRow } from '@raylinea/ui';
import { useState } from 'react';
import { useLogTime } from './use-log-time';
import { useSaveLimit } from './use-save-limit';

const OTHER = 'other';
const OFFERED = [LOG_DAYS_MIN, ...LOG_YEARS.map((years) => years * LOG_YEAR_DAYS)];

interface LogKeptProps {
  readonly company: CompanyProfile;
  /** The log watches the admins too, so its owner alone says how soon it forgets. */
  readonly mayChange: boolean;
}

/** How long the log remembers: a usual time, or any number of days between the two ends. */
export function LogKept({ company, mayChange }: LogKeptProps) {
  const t = useT();
  const { time, isLaw } = useLogTime();
  const save = useSaveLimit(company);
  const [isOther, setOther] = useState(false);
  const { logDays } = company;
  const spanOf = (days: number) =>
    days % LOG_YEAR_DAYS === 0
      ? t('settings.years', { years: days / LOG_YEAR_DAYS })
      : t('settings.days', { days });
  const spans = [...new Set([...OFFERED, logDays])].sort((one, other) => one - other);
  return (
    <SettingRow
      name={t('settings.logKept')}
      about={
        <span className="flex flex-col gap-(--sp-1)">
          <span>
            {isLaw ? t('settings.logKeptWhat', { time }) : t('settings.logKeptGeneral', { time })}
          </span>
          {mayChange ? null : <span>{t('settings.logKeptOwner')}</span>}
        </span>
      }
    >
      {mayChange ? (
        <Select
          ariaLabel={t('settings.logKept')}
          density="functional"
          value={String(logDays)}
          onChange={(next) =>
            next === OTHER ? setOther(true) : void save({ logDays: Number(next) })
          }
          options={[
            ...spans.map((days) => ({ value: String(days), label: spanOf(days) })),
            { value: OTHER, label: t('settings.logKeptOther') },
          ]}
        />
      ) : (
        <span className="text-sm">{spanOf(logDays)}</span>
      )}
      <Dialog open={isOther} onClose={() => setOther(false)} title={t('settings.logKept')}>
        <OtherDays
          start={logDays}
          onClose={() => setOther(false)}
          onSave={(days) => {
            setOther(false);
            void save({ logDays: days });
          }}
        />
      </Dialog>
    </SettingRow>
  );
}

interface OtherDaysProps {
  readonly start: number;
  readonly onSave: (days: number) => void;
  readonly onClose: () => void;
}

function OtherDays({ start, onSave, onClose }: OtherDaysProps) {
  const t = useT();
  const [days, setDays] = useState<number | undefined>(start);
  const [isAsked, setAsked] = useState(false);
  const range = t('settings.logKeptRange', { min: LOG_DAYS_MIN, max: LOG_DAYS_MAX });
  const isFine = days !== undefined && days >= LOG_DAYS_MIN && days <= LOG_DAYS_MAX;
  return (
    <form
      noValidate
      method="post"
      className="flex flex-col gap-(--sp-4)"
      onSubmit={(event) => {
        event.preventDefault();
        setAsked(true);
        if (isFine) onSave(days);
      }}
    >
      <NumberField
        label={t('settings.logKeptDays')}
        value={days}
        // Without the two ends here: the field would put the old number back, and that one would be saved.
        commits="as-typed"
        onCommit={setDays}
        onClear={() => setDays(undefined)}
        hint={isAsked && !isFine ? undefined : range}
        error={isAsked && !isFine ? range : undefined}
      />
      <div className="flex flex-wrap justify-end gap-(--sp-2)">
        <Button variant="secondary" onClick={onClose}>
          {t('save.cancel')}
        </Button>
        <Button submits>{t('save.changes')}</Button>
      </div>
    </form>
  );
}
