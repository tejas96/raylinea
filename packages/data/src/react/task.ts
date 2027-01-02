'use client';
import type { Paginated, Task, TaskCounts, TaskFile } from '@raylinea/contracts';
import { DEFAULT_PAGE_LIMIT } from '@raylinea/contracts';
import {
  createLineReader,
  dayAfter,
  dayAt,
  type LinePerson,
  personAsked,
  type Read,
  type TaskDue,
  type TaskSection,
  type TypedTask,
  takePerson,
  taskRemindAt,
  timeAt,
  type UiLanguage,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { TaskListState, TaskScope } from '../task/repository';
import { useCompanyFeed, useCompanyList, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useCompanyPack } from './market';
import { useColleagues } from './team';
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

/** Each list as one text with `|` between: the reader's own small words round a day, a time and a name. */
export interface TaskLineWords {
  readonly language: UiLanguage;
  readonly before: string;
  readonly after: string;
  readonly keep: string;
  readonly about: string;
  /** With `*` for the name: "for *". */
  readonly who: string;
}

const listOf = (text: string) => text.split('|');
const NOBODY: readonly LinePerson[] = [];

export interface ReadLine extends TypedTask {
  /** A colleague whom the line names and who can be given a to-do. */
  readonly person: LinePerson | null;
}

/**
 * Reads one typed line into a to-do: "Call Ravi tomorrow at 4 for Priya". `mayGive`: whether the person
 * can give it to somebody; else a name is a word like any other.
 */
export function useTaskLine(line: string, words: TaskLineWords, mayGive: boolean): ReadLine {
  const pack = useCompanyPack();
  const formats = pack.kind === 'ready' ? pack.value.formats : null;
  const { language, before, after, keep, about, who } = words;
  const now = Date.now();
  const today = formats === null ? null : dayAt(formats, now);
  // A year of day names is made once a day, not with every key.
  const read = useMemo(
    () =>
      formats === null || today === null
        ? null
        : createLineReader(
            formats,
            {
              language,
              before: listOf(before),
              after: listOf(after),
              keep: listOf(keep),
              about: listOf(about),
            },
            today,
          ),
    [formats, today, language, before, after, keep, about],
  );
  const patterns = listOf(who);
  const asked = mayGive ? personAsked(line, patterns) : '';
  const found = useColleagues(asked, 'task', { enabled: asked !== '' });
  const people = mayGive && found.kind === 'ready' ? found.value : NOBODY;
  const { line: rest, person } = takePerson(line, patterns, people);
  const typed =
    read === null || formats === null
      ? { title: rest.trim(), dueOn: null, dueTime: null, unread: null }
      : read(rest, timeAt(formats, now));
  return { ...typed, person: person === null ? null : { id: person.id, name: person.name } };
}

export function useTask(id: string): Read<Task> {
  const { task } = useRepositories();
  return useCompanyRead(['task', id], (signal) => task.read(id, signal));
}

export function useTaskFiles(id: string): Read<readonly TaskFile[]> {
  const { task } = useRepositories();
  return useCompanyRead(['task', id, 'files'], (signal) => task.files(id, signal));
}

export function useTaskFileActs() {
  const { task } = useRepositories();
  return {
    add: useWrite(task.addFiles),
    remove: useWrite(task.removeFile, { key: ({ fileId }) => fileId }),
  };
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
    giveBack: useWrite(task.giveBack),
  };
}
