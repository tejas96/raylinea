/** To-dos: the sections of the list, when one is due, and who may do what. */
export {
  mayChangeTask,
  mayDeleteTask,
  mayGiveTaskTo,
  mayReturnTask,
  maySeeTask,
  TASK_COMMENT_MAX,
  TASK_NOTE_MAX,
  TASK_SECTIONS,
  TASK_TITLE_MAX,
  TASK_VIEWS,
  type TaskDue,
  type TaskSection,
  type TaskView,
  taskDueAt,
  taskRemindAt,
  taskSection,
  taskSectionDays,
} from './rules';
export {
  createLineReader,
  type LineWords,
  type TypedTask,
} from './typed-line';
export { type LinePerson, personAsked, takePerson } from './typed-person';
