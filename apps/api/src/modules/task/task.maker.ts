import type { EventActor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { firstVersion } from '../../common/db/versions';
import { recordEvent } from '../../common/events/event.repository';
import { addTask, bySourceKey } from './task.repository';

export interface MadeTask {
  readonly title: string;
  readonly note?: string | null;
  readonly assigneeId: string;
  readonly dueOn?: string | null;
  readonly dueTime?: string | null;
  /** From `taskRemindAt`; without one nobody is reminded. */
  readonly remindAt?: Date | null;
  readonly subject?: { readonly kind: string; readonly id: string } | null;
  readonly customerId?: string | null;
  readonly leadId?: string | null;
  readonly projectId?: string | null;
  /** What makes it, and for what: the same key again gives the to-do that is there. */
  readonly sourceKey: string;
}

/** A to-do that another module or a rule writes, in its own transaction. Returns its id. */
export async function makeTask(
  tx: CompanyTx,
  actor: EventActor,
  { subject = null, ...made }: MadeTask,
): Promise<string> {
  const before = await bySourceKey(tx, actor.companyId, made.sourceKey);
  if (before !== null) return before.id;
  const { row } = await madeOnce(tx, actor, made, subject);
  await recordEvent(tx, actor, {
    type: 'task.created',
    subject: { id: row.id, label: row.title },
    customerId: row.customerId,
    leadId: row.leadId,
    projectId: row.projectId,
    facts: { assigneeId: row.assigneeId, giverId: row.giverId },
  });
  return row.id;
}

async function madeOnce(
  tx: CompanyTx,
  actor: EventActor,
  made: Omit<MadeTask, 'subject'>,
  subject: NonNullable<MadeTask['subject']> | null,
) {
  const added = await addTask(
    tx,
    {
      ...made,
      tenantId: actor.companyId,
      giverId: actor.memberId,
      subjectKind: subject?.kind ?? null,
      subjectId: subject?.id ?? null,
      ...firstVersion(actor),
    },
    null,
  );
  if (added.outcome === 'key-reused') throw new Error('a to-do without a key met another');
  return added;
}
