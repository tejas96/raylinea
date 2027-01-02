import type { TaskKind } from '@raylinea/domain';
import type { EventActor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { firstVersion, nextVersion } from '../../common/db/versions';
import { refuseConflict } from '../../common/errors/refuse';
import { lockLeadTasksOf, openOfLead, rehangTasks } from './task.of-lead.repository';
import { addTask, changeTask, type TaskRow } from './task.repository';

export type LeadTaskRow = TaskRow;
type LeadTaskKind = Exclude<TaskKind, 'todo'>;

interface LeadTask {
  readonly leadId: string;
  readonly customerId: string;
  readonly kind: LeadTaskKind;
  readonly dueOn: string;
  readonly dueTime: string | null;
  readonly note: string | null;
  readonly assigneeId: string;
  readonly remindAt: Date | null;
}

/** Sets the one follow-up or visit of a lead: the open one moves, or a new one is written. */
export async function putLeadTask(
  tx: CompanyTx,
  actor: EventActor,
  { leadId, customerId, kind, ...due }: LeadTask,
): Promise<TaskRow> {
  const open = await openOfLead(tx, actor.companyId, leadId, kind);
  if (open !== null) {
    return changeTask(tx, actor.companyId, open.id, {
      ...due,
      remindedAt: null,
      ...nextVersion(open, actor),
    });
  }
  const added = await addTask(
    tx,
    {
      tenantId: actor.companyId,
      kind,
      // Its name is a word of the reader's language, made from its kind and the customer.
      title: '',
      giverId: actor.memberId,
      subjectKind: 'lead',
      subjectId: leadId,
      leadId,
      customerId,
      ...due,
      ...firstVersion(actor),
    },
    null,
  );
  if (added.outcome === 'key-reused') throw new Error('a follow-up without a key met another');
  return added.row;
}

/** `done`: somebody did it. `dropped`: it does not take place. `null` when there is none. */
export async function endLeadTask(
  tx: CompanyTx,
  actor: EventActor,
  leadId: string,
  kind: LeadTaskKind,
  how: 'done' | 'dropped',
): Promise<TaskRow | null> {
  const open = await openOfLead(tx, actor.companyId, leadId, kind);
  if (open === null) return null;
  const now = new Date();
  return changeTask(tx, actor.companyId, open.id, {
    ...(how === 'done' ? { doneAt: now, doneBy: actor.memberId } : { archivedAt: now }),
    ...nextVersion(open, actor),
  });
}

/** What is open of a lead goes to who has the lead now, when it was with who had it before. */
export async function passLeadTasks(
  tx: CompanyTx,
  actor: EventActor,
  leadId: string,
  people: { readonly from: string | null; readonly to: string },
): Promise<void> {
  for (const kind of ['followUp', 'visit'] as const) {
    const open = await openOfLead(tx, actor.companyId, leadId, kind);
    if (open === null || open.assigneeId !== people.from) continue;
    await changeTask(tx, actor.companyId, open.id, {
      assigneeId: people.to,
      ...nextVersion(open, actor),
    });
  }
}

/** All that was written about one lead stands with another one from now on. */
export async function moveLeadTasks(
  tx: CompanyTx,
  actor: EventActor,
  fromId: string,
  to: { readonly leadId: string; readonly customerId: string },
): Promise<void> {
  for (const kind of ['followUp', 'visit'] as const) {
    // The lead that stays keeps its own day.
    const own = await openOfLead(tx, actor.companyId, to.leadId, kind);
    if (own !== null) await endLeadTask(tx, actor, fromId, kind, 'dropped');
  }
  await rehangTasks(tx, actor.companyId, fromId, to);
}

/** A lead has one open follow-up: the old one does not come back beside a new one. */
export async function refuseSecond(
  tx: CompanyTx,
  { kind, leadId, tenantId }: TaskRow,
): Promise<void> {
  if (kind === 'todo' || leadId === null) return;
  if ((await openOfLead(tx, tenantId, leadId, kind)) !== null) {
    refuseConflict('CONFLICT', 'There is a newer one already.');
  }
}

/** All open follow-ups and visits of a person who goes, also those of leads that somebody else has. */
export async function passAllLeadTasks(
  tx: CompanyTx,
  actor: EventActor,
  fromId: string,
  toId: string,
): Promise<void> {
  for (const row of await lockLeadTasksOf(tx, actor.companyId, fromId)) {
    await changeTask(tx, actor.companyId, row.id, {
      assigneeId: toId,
      ...nextVersion(row, actor),
    });
  }
}
