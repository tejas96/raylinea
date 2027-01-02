'use client';
import { useCompanyDays } from '@raylinea/data/react';
import { AnimatePresence, Chip, DatePicker, Text, TimeField, Unfold } from '@raylinea/ui';
import { useState } from 'react';
import { useT } from '../words';

export interface ChosenDay {
  readonly dueOn: string;
  readonly dueTime: string | null;
}

interface NextDayProps {
  readonly value: ChosenDay | null;
  readonly onChange: (value: ChosenDay | null) => void;
}

const DAYS = { tomorrow: 1, threeDays: 3, nextWeek: 7 } as const;

/** When to speak to them again: a press for the usual days, or a day of one's own. */
export function NextDay({ value, onChange }: NextDayProps) {
  const t = useT();
  const days = useCompanyDays();
  const [isOwn, setOwn] = useState(false);
  if (days === null) return null;
  const choose = (dueOn: string) => {
    setOwn(false);
    onChange(!isOwn && value?.dueOn === dueOn ? null : { dueOn, dueTime: value?.dueTime ?? null });
  };
  const isAt = (ahead: number) => !isOwn && value?.dueOn === days.after(ahead);
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <Text variant="field-label">{t('talk.next')}</Text>
      <div className="flex flex-wrap gap-(--sp-2)">
        <Chip active={isAt(DAYS.tomorrow)} onClick={() => choose(days.after(DAYS.tomorrow))}>
          {t('talk.tomorrow')}
        </Chip>
        <Chip active={isAt(DAYS.threeDays)} onClick={() => choose(days.after(DAYS.threeDays))}>
          {t('talk.threeDays')}
        </Chip>
        <Chip active={isAt(DAYS.nextWeek)} onClick={() => choose(days.after(DAYS.nextWeek))}>
          {t('talk.nextWeek')}
        </Chip>
        <Chip
          active={isOwn}
          onClick={() => {
            setOwn(!isOwn);
            onChange(isOwn ? null : { dueOn: value?.dueOn ?? days.after(1), dueTime: null });
          }}
        >
          {t('talk.ownDay')}
        </Chip>
      </div>
      <AnimatePresence initial={false}>
        {isOwn ? (
          <Unfold>
            <div className="grid grid-cols-2 gap-(--sp-4) pt-(--sp-1)">
              <DatePicker
                label={t('field.dueOn')}
                value={value?.dueOn}
                min={days.today}
                onChange={(dueOn) => onChange({ dueOn, dueTime: value?.dueTime ?? null })}
              />
              <TimeField
                label={t('field.dueTime')}
                value={value?.dueTime ?? null}
                onChange={(dueTime) => {
                  if (value !== null) onChange({ ...value, dueTime });
                }}
              />
            </div>
          </Unfold>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
