import type { EventLine } from './line';

export const TASK_EVENTS = {
  'task.created': { action: 'create', subject: 'task', starts: true },
  'task.changed': { action: 'update', subject: 'task' },
  'task.moved': { action: 'update', subject: 'task' },
  'task.done': { action: 'update', subject: 'task', starts: true },
  'task.reopened': { action: 'update', subject: 'task' },
  'task.deleted': { action: 'delete', subject: 'task' },
  'task.commented': { action: 'other', subject: 'task' },
  'task.fileAdded': { action: 'other', subject: 'task' },
  'task.fileRemoved': { action: 'other', subject: 'task' },
  'task.returned': { action: 'update', subject: 'task' },
  'task.due': { action: 'other', subject: 'task', starts: true },
  'task.week': { action: 'other', subject: 'company' },
} as const satisfies Readonly<Record<string, EventLine>>;
