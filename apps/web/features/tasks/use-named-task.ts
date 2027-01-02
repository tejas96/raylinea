'use client';
import type { Task } from '@raylinea/contracts';
import { addressOf } from '../shared';
import { useT } from './words';

/** The next word with a customer, or a visit: it has no title, and its customer is its name. */
export const isOfLead = ({ kind = 'todo' }: Pick<Task, 'kind'>): boolean => kind !== 'todo';

/** A to-do under the name that people read. That of a customer is made from what it is for. */
export function useNamedTask(): <One extends Task>(task: One) => One {
  const t = useT();
  return (task) => {
    if (!isOfLead(task)) return task;
    const name = task.subject?.label ?? t('task.someCustomer');
    return {
      ...task,
      title: task.kind === 'visit' ? t('task.visitOf', { name }) : t('task.talkTo', { name }),
    };
  };
}

/** Where it opens: a word with a customer on the customer's page, where the act itself stands. */
export function addressOfTask({ id, subject, ...task }: Task): string {
  const place = isOfLead(task) && subject?.label != null ? addressOf('lead', subject.id) : null;
  return place ?? `/tasks/${id}`;
}
