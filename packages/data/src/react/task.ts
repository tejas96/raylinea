'use client';
import type { Paginated, Task, TaskCounts } from '@raylinea/contracts';
import { DEFAULT_PAGE_LIMIT } from '@raylinea/contracts';
import {
  createLineReader,
  dayAfter,
  dayAt,
  type Read,
  type TaskDue,
  type TaskSection,
  type TypedTask,
  taskRemindAt,
  timeAt,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { TaskListState, TaskScope } from '../task/repository';
import { useCompanyFeed, useCompanyList, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useCompanyPack } from './market';
import { useWrite } from './write';

export type { TaskListState, TaskScope };

export function useTasks(state: TaskListState): Read<Paginated<Task>> {
  const { task } = useRepositories();
  return useCompanyList(['task', 'list'], state, task.list);
}

/** One section of a view, as far as it was opened. */
export function useTaskSection(
  scope: TaskScope & { readonly search?: string },
  section: TaskSection,
) {
  const { task } = useRepositories();
  return useCompanyFeed(['task', 'section', scope, section], (page) =>
    task.list({ ...scope, section, page, limit: DEFAULT_PAGE_LIMIT, filters: [] }),
  );
}

/** Whether the bell will tell of a day and a time: not when they are over already. */
export function useWillRemind(): (due: TaskDue) => boolean {
  const pack = useCompanyPack();
  const formats = pack.kind === 'ready' ? pack.value.formats : null;
  return (due) => formats === null || taskRemindAt(due, formats, Date.now()) !== null;
}

/** The days that one tap moves a to-do to, as the company's calendar has them. */
export function useTaskDays(): { readonly today: string; readonly tomorrow: string } | null {
  const pack = useCompanyPack();
  if (pack.kind !== 'ready') return null;
  const today = dayAt(pack.value.formats, Date.now());
  return { today, tomorrow: dayAfter(today, 1) };
}

export function useTaskCounts(scope: TaskScope): Read<TaskCounts> {
  const { task } = useRepositories();
  return useCompanyRead(['task', 'counts', scope], (signal) => task.counts(scope, signal));
}

/** Who of the team has something late or due today. Needs `task.seeTeam`. */
export function useTaskPeople({ enabled }: { readonly enabled: boolean }) {
  const { task } = useRepositories();
  return useCompanyRead(['task', 'people'], task.people, {
    enabled,
    isEmpty: (people) => people.length === 0,
  });
}

/**
 * Reads one typed line into a to-do: "Call Ravi tomorrow at 4". `words` are the reader's own small words
 * round a day and a time, each list as one text with `|` between.
 */
export function useTaskLine(words: {
  readonly language: string;
  readonly before: string;
  readonly after: string;
}): (line: string) => TypedTask {
  const pack = useCompanyPack();
  const formats = pack.kind === 'ready' ? pack.value.formats : null;
  const { language, before, after } = words;
  return useMemo(() => {
    if (formats === null) return (line) => ({ title: line.trim(), dueOn: null, dueTime: null });
    const listOf = (text: string) => text.split('|');
    return (line) => {
      const now = Date.now();
      const read = createLineReader(
        formats,
        { language, before: listOf(before), after: listOf(after) },
        { today: dayAt(formats, now), time: timeAt(formats, now) },
      );
      return read(line);
    };
  }, [formats, language, before, after]);
}

export function useTask(id: string): Read<Task> {
  const { task } = useRepositories();
  return useCompanyRead(['task', id], (signal) => task.read(id, signal));
}

export function useTaskActs() {
  const { task } = useRepositories();
  return {
    create: useWrite(task.create),
    change: useWrite(task.change),
    move: useWrite(task.move, { key: ({ id }) => id }),
    setDone: useWrite(task.setDone, { key: ({ id }) => id }),
    remove: useWrite(task.remove, { key: (id) => id }),
    comment: useWrite(task.comment),
  };
}
