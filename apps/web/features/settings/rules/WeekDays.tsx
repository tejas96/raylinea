'use client';
import { Chip, useFormat } from '@raylinea/ui';
import { useT } from './words';

interface WeekDaysProps {
  /** 0 is Sunday. */
  readonly value: readonly number[];
  readonly onChange: (days: number[]) => void;
}

const WEEK = 7;

/** The days of a week in the market's order. One of them at least stays. */
export function WeekDays({ value, onChange }: WeekDaysProps) {
  const t = useT();
  const format = useFormat();
  return (
    <fieldset aria-label={t('leadSet.workDays')} className="flex flex-wrap gap-(--sp-1)">
      {format.weekdayNames('short').map((name, at) => {
        const day = (format.firstDayOfWeek + at) % WEEK;
        const isOn = value.includes(day);
        return (
          <Chip
            key={name}
            pick
            active={isOn}
            onClick={() => {
              const next = isOn ? value.filter((each) => each !== day) : [...value, day];
              if (next.length > 0) onChange([...next].sort((one, other) => one - other));
            }}
          >
            {name}
          </Chip>
        );
      })}
    </fieldset>
  );
}
