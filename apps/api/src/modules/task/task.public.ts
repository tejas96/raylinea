/** To-dos. A module that gives one by itself makes it with `makeTask`, in the transaction of its change. */
export { type TaskKindRule, TaskKinds, type ToldTask } from './task.kinds';
export { type MadeTask, makeTask } from './task.maker';
export { TaskModule } from './task.module';
export {
  endLeadTask,
  type LeadTaskRow,
  moveLeadTasks,
  passAllLeadTasks,
  passLeadTasks,
  putLeadTask,
} from './task.of-lead';
