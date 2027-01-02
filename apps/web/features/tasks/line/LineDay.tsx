'use client';
import { useTaskDays } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Calendar, Chip, Dialog } from '@raylinea/ui';
import { useState } from 'react';
import { useDue } from '../../shared';
import type { TypedLine } from './use-typed-task';

/** The day that the line will get: pressed, it goes; without one, one press gives it one. */
export function LineDay({ typed }: { typed: TypedLine }) {
  const t = useT();
  const due = useDue();
  const days = useTaskDays();
  const [isAsking, setAsking] = useState(false);
  const { dueOn, dueTime, setDay, unread } = typed;
  if (dueOn !== null) {
    return (
      <Chip active onClick={() => setDay(null)}>
        {due(dueOn, dueTime).said}
      </Chip>
    );
  }
  if (days === null) return null;
  const meant = unread?.why === 'maybe' ? unread.day : null;
  return (
    <>
      {meant === null ? null : (
        <Chip active={false} onClick={() => setDay(meant)}>
          {due(meant, null).said}
        </Chip>
      )}
      <Chip active={false} onClick={() => setDay(days.today)}>
        {t('due.today')}
      </Chip>
      <Chip active={false} onClick={() => setDay(days.tomorrow)}>
        {t('due.tomorrow')}
      </Chip>
      <Chip glyph="calendar" onClick={() => setAsking(true)}>
        {t('task.otherDay')}
      </Chip>
      <Dialog open={isAsking} onClose={() => setAsking(false)} title={t('task.whichDay')}>
        <Calendar
          onChange={(day) => {
            setDay(day);
            setAsking(false);
          }}
        />
      </Dialog>
    </>
  );
}
