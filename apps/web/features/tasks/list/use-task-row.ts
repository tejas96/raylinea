'use client';
import type { Task } from '@raylinea/contracts';
import { useKnownMe } from '@raylinea/data/react';
import type { MenuItem, WorkLine } from '@raylinea/ui';
import { useDue, useFaces, useGo, useMoment } from '../../shared';
import { addressOfTask, isOfLead, useNamedTask } from '../use-named-task';
import { useT } from '../words';
import { type TaskInHand, useTaskDo } from './use-task-do';
import { useTaskMoves } from './use-task-moves';

interface TaskRowInput {
  /** The to-dos that are drawn, for their faces. */
  readonly tasks: readonly Task[];
  /** Found by a search, so no heading names their day. */
  readonly isFound?: boolean;
  readonly onOpen: (id: string) => void;
  readonly onDay: (task: TaskInHand) => void;
  readonly onDelete: (task: TaskInHand) => void;
}

/** A to-do as a line of a list: what, whose, from whom, by when, and the acts that one press does. */
export function useTaskRow({
  tasks,
  isFound = false,
  onOpen,
  onDay,
  onDelete,
}: TaskRowInput): (task: Task) => WorkLine {
  const t = useT();
  const due = useDue();
  const { momentOf } = useMoment();
  const me = useKnownMe()?.member?.id;
  const faceOf = useFaces(tasks.map(({ assignee }) => assignee));
  const { tick, moveTo, isDone: isDoneNow } = useTaskDo();
  const movesOf = useTaskMoves({ moveTo, onDay });
  const named = useNamedTask();
  const go = useGo();

  const aboutOf = ({ giver, assignee, doneAt, doneByName }: Task) => {
    if (doneAt !== null) {
      return t('task.doneBy', {
        who: doneByName ?? t('history.system'),
        when: momentOf(doneAt, 'inText'),
      });
    }
    const from = giver === null || giver.id === me || giver.id === assignee.id ? null : giver.name;
    if (assignee.id === me) return from === null ? undefined : t('task.from', { who: from });
    return from === null
      ? t('home.hasIt', { who: assignee.name })
      : t('task.hasItFrom', { who: assignee.name, from });
  };
  const whenSaid = ({ section, dueOn, dueTime, doneAt }: Task): WorkLine['when'] => {
    if (dueOn === null || doneAt !== null) return undefined;
    const when = due(dueOn, dueTime);
    return !isFound && (section === 'today' || section === 'tomorrow') ? when.rest : when;
  };
  const moreOf = (task: Task): WorkLine['more'] => {
    const remove: MenuItem[] = task.mayDelete
      ? [
          { key: 'gap', separator: true },
          {
            key: 'delete',
            label: t('task.delete'),
            destructive: true,
            onSelect: () => onDelete(task),
          },
        ]
      : [];
    const moves = task.mayChange && task.doneAt === null ? movesOf(task) : [];
    const items = [...moves, ...remove];
    return items.length === 0 ? undefined : { label: t('list.acts', { name: task.title }), items };
  };

  return (read) => {
    const task = named(read);
    const { id, title, doneAt, mayChange, assignee, commentCount } = task;
    const isDone = isDoneNow(id, doneAt !== null);
    return {
      key: id,
      title,
      open: {
        href: addressOfTask(task),
        onOpen: () => (isOfLead(task) ? go(addressOfTask(task)) : onOpen(id)),
      },
      about: aboutOf(task),
      comments:
        commentCount === 0
          ? undefined
          : { count: commentCount, label: t('task.comments', { count: commentCount }) },
      tick: {
        isDone,
        label: isDone ? t('task.reopen', { title }) : t('task.finish', { title }),
        onChange: mayChange ? (next) => tick(task, next) : undefined,
      },
      when: whenSaid(task),
      who: assignee.id === me ? undefined : faceOf(assignee),
      more: moreOf(task),
    };
  };
}
