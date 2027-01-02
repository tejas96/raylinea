'use client';
import type { Paginated, Task, TaskCounts, TaskFile } from '@raylinea/contracts';
import { MAX_PAGE_LIMIT } from '@raylinea/contracts';
import {
  dayAfter,
  dayAt,
  mapRead,
  missedReminder,
  type Read,
  type ReadFailure,
  soonDays,
  TASK_SECTIONS,
  type TaskDue,
  type TaskSection,
} from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import type { SeesAsk, TaskListState, TaskScope } from '../task/repository';
import { useCompanyFeed, useCompanyList, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useCompanyPack } from './market';
import { useWrite } from './write';

export type { TaskListState, TaskScope };

export function useTasks(state: TaskListState): Read<Paginated<Task>> {
  const { task } = useRepositories();
  return useCompanyList(companyReads.tasks(), state, task.list);
}

const NO_TASKS: readonly Task[] = [];

type SectionScope = TaskScope & { readonly search?: string };

const OPEN_SECTIONS = TASK_SECTIONS.filter((section) => section !== 'done');

/** What a section shows before somebody asks for more. */
export const SECTION_START = 20;

/** One section of a view, as far as it was opened: `limit` at a time. */
export function useTaskSection(
  scope: SectionScope,
  section: TaskSection,
  { limit = SECTION_START, enabled }: { readonly limit?: number; readonly enabled?: boolean } = {},
) {
  const { task } = useRepositories();
  return useCompanyFeed(
    companyReads.taskSection(scope, section, limit),
    (page) => task.list({ ...scope, section, page, limit, filters: [] }),
    { enabled },
  );
}

/** Each section by its name; one that is not in `asked` is not read. */
function useSections(scope: SectionScope, asked: readonly TaskSection[], limit?: number) {
  const asks = (section: TaskSection) => ({ limit, enabled: asked.includes(section) });
  return {
    late: useTaskSection(scope, 'late', asks('late')),
    today: useTaskSection(scope, 'today', asks('today')),
    tomorrow: useTaskSection(scope, 'tomorrow', asks('tomorrow')),
    soon: useTaskSection(scope, 'soon', asks('soon')),
    later: useTaskSection(scope, 'later', asks('later')),
    noDate: useTaskSection(scope, 'noDate', asks('noDate')),
    done: useTaskSection(scope, 'done', asks('done')),
  };
}

/** Why sections of a view did not come, said once for all of them, with the one press that asks again. */
export function useSectionsFailure(
  scope: SectionScope,
  asked: readonly TaskSection[],
): { readonly failure: ReadFailure; readonly retry: () => void } | null {
  const failed = Object.values(useSections(scope, asked)).flatMap(({ read, shown }) =>
    read.kind === 'failed' && shown.length === 0 ? [read] : [],
  );
  const [first] = failed;
  if (first === undefined) return null;
  return {
    failure: first.failure,
    retry: () => {
      for (const { retry } of failed) retry?.();
    },
  };
}

/** A column of the days: one day, or what has no day of its own there (`late`, `later`, `noDate`). */
export interface TaskDay {
  readonly key: string;
  readonly section: TaskSection;
  readonly day: string | null;
  readonly tasks: readonly Task[];
  readonly count: number;
}

/** As many days as stand beside one another with room for a to-do's name. */
const DAYS_SHOWN = 5;

/** The open to-dos of a view, by day: what is late, the next days, what comes later, and what has no day. */
export function useTaskDayColumns(scope: TaskScope): Read<readonly TaskDay[]> {
  const days = useTaskDays();
  const sections = useSections(scope, OPEN_SECTIONS, MAX_PAGE_LIMIT);
  const { late, today, tomorrow, soon, later, noDate } = sections;
  const reads = OPEN_SECTIONS.map((section) => sections[section].read);
  const notReady = reads.find(({ kind }) => kind !== 'ready' && kind !== 'empty');
  if (days === null) return { kind: 'loading' };
  if (notReady !== undefined) return mapRead(notReady, () => []);
  const whole = (section: TaskSection, { shown, totalCount }: typeof late, day: string | null) => ({
    ...{ key: day ?? section, section, day },
    ...{ tasks: shown, count: totalCount },
  });
  const next = soonDays(days.today)
    // Today and tomorrow are the first two.
    .slice(0, DAYS_SHOWN - 2)
    .map((day): TaskDay => {
      const tasks = soon.shown.filter(({ dueOn }) => dueOn === day);
      return { key: day, section: 'soon', day, tasks, count: tasks.length };
    });
  const past = soon.shown.filter(({ dueOn }) => !next.some(({ day }) => day === dueOn));
  return {
    kind: 'ready',
    value: [
      whole('late', late, null),
      whole('today', today, days.today),
      whole('tomorrow', tomorrow, days.tomorrow),
      ...next,
      {
        ...{ key: 'later', section: 'later', day: null },
        ...{ tasks: [...past, ...later.shown], count: past.length + later.totalCount },
      },
      whole('noDate', noDate, null),
    ],
  };
}

/** The time, `HH:mm`, for which no reminder comes any more, as it is over already; `null` while one comes. */
export function useMissedReminder(): (due: TaskDue) => string | null {
  const pack = useCompanyPack();
  const formats = pack.kind === 'ready' ? pack.value.formats : null;
  return (due) => (formats === null ? null : missedReminder(due, formats, Date.now()));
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
  return useCompanyRead(companyReads.taskCounts(scope), (signal) => task.counts(scope, signal));
}

/** Who of the team has something late or due today. Needs `task.seeTeam`. */
export function useTaskPeople({ enabled }: { readonly enabled: boolean }) {
  const { task } = useRepositories();
  return useCompanyRead(companyReads.taskPeople(), task.people, {
    enabled,
    isEmpty: (people) => people.length === 0,
  });
}

/** The open to-dos that belong to a customer, of everybody whose to-dos the reader sees. */
export function useCustomerTasks(customerId: string): readonly Task[] {
  const read = useTasks({
    ...{ view: 'team', customerId, page: 1, limit: MAX_PAGE_LIMIT, filters: [] },
    ...{ sort: 'dueOn', direction: 'asc' },
  });
  // The next word and the visit stand over the page already, as its one next step.
  return read.kind === 'ready'
    ? read.value.items.filter(({ kind = 'todo' }) => kind === 'todo')
    : NO_TASKS;
}

/** Whether somebody can open what a to-do for them is about; `null` while that is not known. */
export function useSeesSubject(ask: SeesAsk | null): boolean | null {
  const { task } = useRepositories();
  const read = useCompanyRead(
    companyReads.taskSees(ask),
    async (signal) => ask === null || (await task.sees(ask, signal)),
    { enabled: ask !== null },
  );
  return ask !== null && read.kind === 'ready' ? read.value : null;
}

export function useTask(id: string): Read<Task> {
  const { task } = useRepositories();
  return useCompanyRead(companyReads.task(id), (signal) => task.read(id, signal));
}

export function useTaskFiles(id: string): Read<readonly TaskFile[]> {
  const { task } = useRepositories();
  return useCompanyRead(companyReads.taskFiles(id), (signal) => task.files(id, signal));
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
