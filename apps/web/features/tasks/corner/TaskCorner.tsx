'use client';
import { useAccess } from '@raylinea/data/react';
import { later, useCorner } from '../../shared';

const TodoPanel = later(() => import('./TodoPanel').then((file) => file.TodoPanel));

/** My to-dos over any page. The bar, the key T and "New" open it. */
export function TaskCorner() {
  const { can, sees } = useAccess();
  const { isOpen, close } = useCorner();
  return can('task.use') && sees('tasks') ? <TodoPanel open={isOpen} onClose={close} /> : null;
}
