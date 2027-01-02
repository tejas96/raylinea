'use client';
import { useTaskDays } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import type { MenuItem } from '@raylinea/ui';
import type { TaskInHand, useTaskDo } from './use-task-do';

interface TaskMovesInput {
  readonly moveTo: ReturnType<typeof useTaskDo>['moveTo'];
  /** Asks for any other day. */
  readonly onDay: (task: TaskInHand) => void;
}

/** The days that a to-do can be moved to, as lines of its menu: in every list the same. */
export function useTaskMoves({ moveTo, onDay }: TaskMovesInput): (task: TaskInHand) => MenuItem[] {
  const t = useT();
  const days = useTaskDays();
  return (task) => {
    if (days === null) return [];
    const to = (key: string, label: MenuItem['label'], day: string) =>
      task.dueOn === day ? [] : [{ key, label, onSelect: () => moveTo(task, day) }];
    return [
      ...to('today', t('task.toToday'), days.today),
      ...to('tomorrow', t('task.toTomorrow'), days.tomorrow),
      { key: 'day', label: t('task.toDay'), onSelect: () => onDay(task) },
      ...(task.dueOn === null
        ? []
        : [{ key: 'none', label: t('task.toNoDay'), onSelect: () => moveTo(task, null) }]),
    ];
  };
}
