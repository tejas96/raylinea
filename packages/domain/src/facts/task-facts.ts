import type { FactLine } from './line';

export const TASK_FACTS = {
  'task.title': { kind: 'text' },
  'task.assignee': { kind: 'oneOf', options: 'members' },
  'task.giver': { kind: 'oneOf', options: 'members' },
  'task.dueOn': { kind: 'date' },
  'task.isDone': { kind: 'yesNo' },
  'task.doneAt': { kind: 'date' },
  'task.createdAt': { kind: 'date' },
} as const satisfies Readonly<Record<string, FactLine>>;
