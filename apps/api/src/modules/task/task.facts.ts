import type { FactBook } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { type FactSubject, factsFrom } from '../../common/facts/fact-sources';
import { readTasks } from './task.repository';

export async function taskFacts(
  tx: CompanyTx,
  actor: Actor,
  subject: FactSubject,
): Promise<FactBook> {
  if (subject.kind !== 'task') return {};
  const [row] = await readTasks(tx, actor, [subject.id]);
  if (row === undefined) return {};
  return factsFrom(
    { kind: 'task', id: row.id, at: row.updatedAt },
    {
      'task.title': ['title', row.title],
      'task.assignee': ['assigneeId', row.assigneeId],
      'task.giver': ['giverId', row.giverId],
      'task.dueOn': ['dueOn', row.dueOn],
      'task.isDone': ['doneAt', row.doneAt !== null],
      'task.doneAt': ['doneAt', row.doneAt],
      'task.createdAt': ['createdAt', row.createdAt],
    },
  );
}
