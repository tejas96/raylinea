import type { Zoned } from '../format/datetime';
import { dayAfter, instantOf, minutesOf } from '../format/instant';
import type { Right } from '../rights';

export const TASK_TITLE_MAX = 150;
export const TASK_NOTE_MAX = 4_000;
export const TASK_COMMENT_MAX = 2_000;

/** `followUp`: the next word with a customer. `visit`: a day at their house. Both belong to a lead. */
export const TASK_KINDS = ['todo', 'followUp', 'visit'] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

/** Where a to-do stands on the list, in the order the list shows. */
export const TASK_SECTIONS = [
  'late',
  'today',
  'tomorrow',
  'soon',
  'later',
  'noDate',
  'done',
] as const;
export type TaskSection = (typeof TASK_SECTIONS)[number];

/** Whose to-dos a list shows. */
export const TASK_VIEWS = ['mine', 'given', 'team'] as const;
export type TaskView = (typeof TASK_VIEWS)[number];

export interface TaskDue {
  /** `YYYY-MM-DD`, a day of the company. */
  readonly dueOn: string | null;
  /** `HH:MM` on the company's clock. */
  readonly dueTime: string | null;
}

/** What comes up: the days up to a week from today. */
const SOON_DAYS = 7;
const MORNING = '09:00';

/** The instant a to-do is due: its time, or the morning of its day. `null` without a day. */
export function taskDueAt({ dueOn, dueTime }: TaskDue, zoned: Zoned): number | null {
  return dueOn === null ? null : instantOf(zoned, dueOn, minutesOf(dueTime ?? MORNING));
}

/** When to remind: at the due time, or not at all for a time that is over already. */
export function taskRemindAt(due: TaskDue, zoned: Zoned, now: number): number | null {
  const at = taskDueAt(due, zoned);
  return at === null || at <= now ? null : at;
}

/** The time that is over already, so that no reminder comes: its own or the morning. `null` while one comes. */
export function missedReminder(due: TaskDue, zoned: Zoned, now: number): string | null {
  if (due.dueOn === null || taskRemindAt(due, zoned, now) !== null) return null;
  return due.dueTime ?? MORNING;
}

/** `today` is the company's day. */
export function taskSection(
  task: { readonly dueOn: string | null; readonly isDone: boolean },
  today: string,
): TaskSection {
  if (task.isDone) return 'done';
  if (task.dueOn === null) return 'noDate';
  if (task.dueOn < today) return 'late';
  if (task.dueOn === today) return 'today';
  if (task.dueOn === dayAfter(today, 1)) return 'tomorrow';
  return task.dueOn <= dayAfter(today, SOON_DAYS) ? 'soon' : 'later';
}

/** The days of the section `soon`, one by one. */
export const soonDays = (today: string): string[] =>
  Array.from({ length: SOON_DAYS - 1 }, (_, at) => dayAfter(today, at + 2));

/** The days a section holds, both ends included, for a list that is read by section. */
export function taskSectionDays(
  section: TaskSection,
  today: string,
): { readonly from: string | null; readonly to: string | null } {
  const tomorrow = dayAfter(today, 1);
  switch (section) {
    case 'late':
      return { from: null, to: dayAfter(today, -1) };
    case 'today':
      return { from: today, to: today };
    case 'tomorrow':
      return { from: tomorrow, to: tomorrow };
    case 'soon':
      return { from: dayAfter(today, 2), to: dayAfter(today, SOON_DAYS) };
    case 'later':
      return { from: dayAfter(today, SOON_DAYS + 1), to: null };
    case 'noDate':
    case 'done':
      return { from: null, to: null };
  }
}

interface TaskPeople {
  /** The member who does it. */
  readonly assigneeId: string;
  /** The member who gave it; `null` for one the product made. */
  readonly giverId: string | null;
}

interface TaskActor {
  readonly memberId: string;
  readonly rights: ReadonlySet<Right>;
}

const isOwn = (actor: TaskActor, task: TaskPeople) =>
  task.assigneeId === actor.memberId || task.giverId === actor.memberId;

export function maySeeTask(actor: TaskActor, task: TaskPeople): boolean {
  return isOwn(actor, task) || actor.rights.has('task.seeTeam');
}

/** Change, move, finish and reopen: the person it is for, the giver, and who manages to-dos. */
export function mayChangeTask(actor: TaskActor, task: TaskPeople): boolean {
  return isOwn(actor, task) || actor.rights.has('task.manage');
}

/** A job that somebody gave is theirs to take away, or that of who manages to-dos. */
export function mayDeleteTask(actor: TaskActor, task: TaskPeople): boolean {
  if (actor.rights.has('task.manage') || task.giverId === actor.memberId) return true;
  return task.giverId === null && task.assigneeId === actor.memberId;
}

/** Who got a job from somebody can give it back with a reason. Done, it is nobody's to give back. */
export function mayReturnTask(
  actor: TaskActor,
  { assigneeId, giverId, isDone }: TaskPeople & { readonly isDone: boolean },
): boolean {
  return !isDone && assigneeId === actor.memberId && giverId !== null && giverId !== assigneeId;
}

/** Everybody may take a to-do on themselves; for somebody else it needs the right. */
export function mayGiveTaskTo(actor: TaskActor, assigneeId: string): boolean {
  return assigneeId === actor.memberId || actor.rights.has('task.give');
}
