'use client';
import type { Task } from '@raylinea/contracts';
import { useKnownMe, useTaskDays } from '@raylinea/data/react';
import type { TaskView } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import type { MenuItem, WorkLine } from '@raylinea/ui';
import { useDue, useFaces, useWhen } from '../../shared';
import { type TaskInHand, useTaskDo } from './use-task-do';

interface TaskRowInput {
  readonly view: TaskView;
  /** The to-dos that are drawn, for their faces. */
  readonly tasks: readonly Task[];
  /** Found by a search, so no heading names their day. */
  readonly isFound?: boolean;
  readonly onOpen: (id: string) => void;
  readonly onDay: (task: TaskInHand) => void;
  readonly onDelete: (task: TaskInHand) => void;
}

/** A to-do as a line of a list: what, from whom, by when, and the acts that one press does. */
export function useTaskRow({
  view,
  tasks,
  isFound = false,
  onOpen,
  onDay,
  onDelete,
}: TaskRowInput): (task: Task) => WorkLine {
  const t = useT();
  const due = useDue();
  const whenOf = useWhen();
  const days = useTaskDays();
  const me = useKnownMe()?.member?.id;
  const faceOf = useFaces(tasks.map(({ assignee }) => assignee));
  const { tick, moveTo, isOut } = useTaskDo();

  const aboutOf = ({ giver, doneAt, doneByName }: Task) => {
    if (doneAt !== null) {
      return t('task.doneBy', { who: doneByName ?? t('history.system'), when: whenOf(doneAt) });
    }
    return giver === null || giver.id === me ? undefined : t('task.from', { who: giver.name });
  };
  const movesOf = (task: Task): MenuItem[] => {
    if (days === null || task.doneAt !== null) return [];
    const to = (key: string, label: MenuItem['label'], day: string) =>
      task.dueOn === day ? [] : [{ key, label, onSelect: () => moveTo(task, day) }];
    return [
      ...to('today', t('task.toToday'), days.today),
      ...to('tomorrow', t('task.toTomorrow'), days.tomorrow),
      { key: 'day', label: t('task.toDay'), onSelect: () => onDay(task) },
      { key: 'gap', separator: true },
    ];
  };

  const whenSaid = ({ section, dueOn, dueTime, doneAt }: Task): WorkLine['when'] => {
    if (dueOn === null || doneAt !== null) return undefined;
    const when = due(dueOn, dueTime);
    return !isFound && (section === 'today' || section === 'tomorrow') ? when.rest : when;
  };
  const moreOf = (task: Task): WorkLine['more'] => {
    if (!task.mayChange) return undefined;
    const remove: MenuItem = {
      key: 'delete',
      label: t('task.delete'),
      destructive: true,
      onSelect: () => onDelete(task),
    };
    return { label: t('list.acts', { name: task.title }), items: [...movesOf(task), remove] };
  };
  const actOf = ({ section, mayChange, ...task }: Task): WorkLine['act'] =>
    (section === 'late' || section === 'today') && mayChange && days !== null
      ? {
          label: t('task.toTomorrow'),
          onPress: () => moveTo(task, days.tomorrow),
          isOut: isOut(task.id),
        }
      : undefined;

  return (task) => {
    const { id, title, doneAt, mayChange, assignee } = task;
    const isDone = doneAt !== null;
    return {
      key: id,
      title,
      open: { href: `/tasks/${id}`, onOpen: () => onOpen(id) },
      about: aboutOf(task),
      tick: {
        isDone,
        label: isDone ? t('task.reopen', { title }) : t('task.finish', { title }),
        onChange: mayChange ? (next) => tick(task, next) : undefined,
      },
      when: whenSaid(task),
      who: view === 'mine' || assignee.id === me ? undefined : faceOf(assignee),
      act: actOf(task),
      more: moreOf(task),
    };
  };
}
