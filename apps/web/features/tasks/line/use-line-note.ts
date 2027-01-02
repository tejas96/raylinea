'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { useMissedReminder } from '@raylinea/data/react';
import type { TaskDue } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { useFormat } from '@raylinea/ui';
import type { TypedLine } from './use-typed-task';

/** What to say before a to-do is saved whose time is over already, so that nobody waits for its reminder. */
export function useReminderNote(): (due: TaskDue) => TranslatedText | undefined {
  const t = useT();
  const format = useFormat();
  const missed = useMissedReminder();
  return (due) => {
    const time = missed(due);
    if (time === null) return undefined;
    return due.dueTime === null
      ? t('task.morningOver', { time: format.time(time) })
      : t('task.timeOver');
  };
}

/** The one thing to know about a typed line: a day that was not understood, or a reminder that will not come. */
export function useLineNote({ unread, dueOn, dueTime }: TypedLine): TranslatedText | undefined {
  const t = useT();
  const note = useReminderNote();
  if (unread === null) return note({ dueOn, dueTime });
  const { text, why } = unread;
  if (why === 'noDay') return t('task.unreadDay', { text });
  return why === 'over' ? t('task.unreadOver', { text }) : t('task.unreadMaybe', { text });
}
