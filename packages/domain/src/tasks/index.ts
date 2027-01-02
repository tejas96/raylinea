/** To-dos: the sections of the list, when one is due, and who may do what. */
export {
  mayChangeTask,
  mayDeleteTask,
  mayGiveTaskTo,
  mayReturnTask,
  maySeeTask,
  missedReminder,
  soonDays,
  TASK_COMMENT_MAX,
  TASK_KINDS,
  TASK_NOTE_MAX,
  TASK_SECTIONS,
  TASK_TITLE_MAX,
  TASK_VIEWS,
  type TaskDue,
  type TaskKind,
  type TaskSection,
  type TaskView,
  taskDueAt,
  taskRemindAt,
  taskSection,
  taskSectionDays,
} from './rules';
export { createLineReader, type TypedTask } from './typed-line';
export type { UnreadDay } from './typed-line-day';
export {
  type LinePerson,
  lastWordOf,
  type NamedInLine,
  namedInLine,
  personAsked,
  whoWords,
} from './typed-person';
