'use client';
import type { Task } from '@raylinea/contracts';
import { readAs, type TaskDay, useKnownMe, useTaskDayColumns } from '@raylinea/data/react';
import { Avatar, Board, type BoardColumn, useFormat } from '@raylinea/ui';
import { useDue, useFaces, useGo } from '../../shared';
import { addressOfTask, isOfLead, useNamedTask } from '../use-named-task';
import { useT } from '../words';
import type { TaskListScope } from './TaskSections';
import { useTaskAsks } from './use-task-asks';
import { useTaskDo } from './use-task-do';

const FACE = 24;

interface TaskDaysProps {
  readonly scope: TaskListScope;
  readonly onOpen: (id: string) => void;
}

/** The next days in columns. A card that is dragged to another day keeps its time, and its reminder goes along. */
export function TaskDays({ scope, onOpen }: TaskDaysProps) {
  const t = useT();
  const format = useFormat();
  const due = useDue();
  const me = useKnownMe()?.member?.id;
  const { tick, moveTo } = useTaskDo();
  const { askDay, askDelete, asks } = useTaskAsks();
  const named = useNamedTask();
  const go = useGo();
  const days = readAs(useTaskDayColumns(scope), (columns) =>
    columns.map((column) => ({ ...column, tasks: column.tasks.map(named) })),
  );
  const all = days.kind === 'ready' ? days.value : [];
  const faceOf = useFaces(all.flatMap(({ tasks }) => tasks.map(({ assignee }) => assignee)));

  const columnOf = ({ key, section, day, tasks, count }: TaskDay): BoardColumn<Task> => ({
    key,
    label:
      section === 'soon' && day !== null
        ? t('task.dayNamed', { weekday: format.weekday(day, 'short'), day: format.dayMonth(day) })
        : t(`taskSection.${section}`),
    tone: section === 'late' && count > 0 ? 'danger' : 'neutral',
    count,
    cards: tasks,
  });
  /** What is late is no place to go to, and its own column moves nothing. */
  const movesOf = (task: Task) =>
    task.mayChange
      ? all
          .filter(({ section, tasks }) => section !== 'late' && !tasks.includes(task))
          .map(({ key }) => key)
      : [];
  const move = (task: Task, to: string) => {
    const column = all.find(({ key }) => key === to);
    if (column === undefined) return;
    // A day further off has no column of its own, so the calendar asks for it.
    if (column.section === 'later') askDay(task);
    else moveTo(task, column.day);
  };
  const bodyOf = (task: Task) => {
    const { dueOn, dueTime, assignee } = task;
    const when = dueOn === null ? null : due(dueOn, dueTime);
    // The head of a day says the day.
    const hasDay = all.some(({ day, tasks }) => day !== null && tasks.includes(task));
    const said = hasDay ? when?.rest?.said : when?.said;
    return (
      <span className="flex items-center justify-between gap-(--sp-2)">
        <span data-late={when?.isLate} className="data-[late=true]:text-danger">
          {said}
        </span>
        {assignee.id === me ? null : <Avatar size={FACE} {...faceOf(assignee)} />}
      </span>
    );
  };

  return (
    <>
      <Board<Task, string>
        fits
        label={t('task.asDays')}
        columns={readAs(days, (columns) =>
          // Nothing can be put into what is late, so without a card it is no column.
          columns.filter(({ section, count }) => section !== 'late' || count > 0).map(columnOf),
        )}
        keyOf={({ id }) => id}
        nameOf={({ title }) => title}
        hrefOf={addressOfTask}
        body={bodyOf}
        onOpen={(task) => (isOfLead(task) ? go(addressOfTask(task)) : onOpen(task.id))}
        movesOf={movesOf}
        onMove={move}
        acts={(task) => [
          ...(task.mayChange
            ? [{ key: 'done', label: t('task.finishIt'), onSelect: () => tick(task, true) }]
            : []),
          ...(task.mayDelete
            ? [
                {
                  key: 'delete',
                  label: t('task.delete'),
                  destructive: true,
                  onSelect: () => askDelete(task),
                },
              ]
            : []),
        ]}
        empty={null}
      />
      {asks}
    </>
  );
}
