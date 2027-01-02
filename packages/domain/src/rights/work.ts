import type { Right } from './catalogue';
import type { Page } from './pages';
import type { Permissions } from './rules';

/**
 * The kinds of work that one person can put on another, and what a role needs to see it at all: a job for
 * somebody without the page lies in a hole. A later part adds its line, by the name of its open work.
 */
export const WORK_NEEDS = {
  task: { right: 'task.use', page: 'tasks' },
  lead: { right: null, page: 'leads' },
} as const satisfies Readonly<
  Record<string, { readonly right: Right | null; readonly page: Page }>
>;
export type WorkKindName = keyof typeof WORK_NEEDS;
export const WORK_KINDS = Object.keys(WORK_NEEDS) as readonly WorkKindName[];

export function mayTakeWork(kind: WorkKindName, { rights, hiddenPages }: Permissions): boolean {
  const { right, page } = WORK_NEEDS[kind];
  return (right === null || rights.has(right)) && !hiddenPages.has(page);
}
