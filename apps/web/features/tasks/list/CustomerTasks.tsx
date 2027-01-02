'use client';
import { useCustomerTasks } from '@raylinea/data/react';
import { WorkList } from '@raylinea/ui';
import { useGo } from '../../shared';
import { useT } from '../words';
import { useTaskAsks } from './use-task-asks';
import { useTaskRow } from './use-task-row';

/** What is still to do for a customer. Nothing is drawn while there is nothing; the key T writes one. */
export function CustomerTasks({ customerId }: { readonly customerId: string }) {
  const t = useT();
  const go = useGo();
  const tasks = useCustomerTasks(customerId);
  const { askDay, askDelete, asks } = useTaskAsks();
  const lineOf = useTaskRow({
    tasks,
    isFound: true,
    onOpen: (id) => go(`/tasks/${id}`),
    onDay: askDay,
    onDelete: askDelete,
  });
  if (tasks.length === 0) return asks;
  return (
    <>
      <WorkList
        label={t('page.tasks')}
        groups={[
          {
            ...{ key: 'open', name: t('page.tasks') },
            ...{ count: tasks.length, lines: tasks.map(lineOf) },
          },
        ]}
      />
      {asks}
    </>
  );
}
