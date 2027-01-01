'use client';
import type { Paginated, Task, TaskCounts } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { TaskListState, TaskScope } from '../task/repository';
import { useCompanyList, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useWrite } from './write';

export function useTasks(state: TaskListState): Read<Paginated<Task>> {
  const { task } = useRepositories();
  return useCompanyList(['task', 'list'], state, task.list);
}

export function useTaskCounts(scope: TaskScope): Read<TaskCounts> {
  const { task } = useRepositories();
  return useCompanyRead(['task', 'counts', scope], (signal) => task.counts(scope, signal));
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
