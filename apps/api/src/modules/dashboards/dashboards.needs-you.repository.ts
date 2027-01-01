import { BULK_ASSIGN_MAX, type MemberRef } from '@raylinea/contracts';
import {
  customer,
  type DbTransaction,
  lead,
  leadStageTransition,
  project,
  projectBlocker,
  task,
} from '@raylinea/db';
import {
  type CalendarDate,
  type LeadStage,
  lightestHolderOf,
  UNASSIGNED_ESCALATES_AFTER_MS,
} from '@raylinea/domain';
import { unopenedProposals } from '@raylinea/studio-server/proposals';
import { and, asc, count, eq, isNull, lt, min, type SQL, sql } from 'drizzle-orm';
import {
  activeLead,
  awaitingTriage,
  leadAssignersOf,
  leadCustomerJoin,
  leadHoldersOf,
  openLeadCountsOf,
} from '../crm/crm.public';

/*
 * "What needs you" on the caller's transaction: each item a bounded read — a count, an
 * oldest row, or the top three — under the reader's lead or project predicate and the tenant.
 */

/**
 * Leads with no owner past a day (without its once-only notice mark): how many,
 * the oldest one's wait, the ids oldest first (as many as one bulk assign takes), and who to give
 * them to — the member who works leads (holds, never assigns) with the fewest open ones, never the
 * reader (plan gap 17).
 */
export async function unassignedOf(
  tx: DbTransaction,
  tenantId: string,
  scope: SQL,
  now: number,
  readerId: string,
): Promise<{
  count: number;
  oldest: Date | null;
  leadIds: string[];
  suggested: (MemberRef & { openLeads: number }) | null;
}> {
  const waiting = and(
    eq(lead.tenantId, tenantId),
    awaitingTriage,
    lt(lead.createdAt, new Date(now - UNASSIGNED_ESCALATES_AFTER_MS)),
    scope,
  );
  const [row] = await tx
    .select({ count: count(), oldest: min(lead.createdAt) })
    .from(lead)
    .where(waiting);
  const total = row?.count ?? 0;
  if (total === 0) return { count: 0, oldest: null, leadIds: [], suggested: null };
  const ids = await tx
    .select({ id: lead.id })
    .from(lead)
    .where(waiting)
    .orderBy(asc(lead.createdAt), asc(lead.id))
    .limit(BULK_ASSIGN_MAX);
  // The offer goes to someone who works leads, not to a person who hands them out (an owner or a
  // manager holds few and would always be offered them), and never to the reader.
  const assigners = new Set(
    (await leadAssignersOf(tx, tenantId)).map((member) => member.userId).concat(readerId),
  );
  const holders = (await leadHoldersOf(tx, tenantId)).filter(
    (holder) => !assigners.has(holder.userId),
  );
  const loads = await openLeadCountsOf(
    tx,
    tenantId,
    holders.map((holder) => holder.userId),
  );
  return {
    count: total,
    oldest: row?.oldest ?? null,
    leadIds: ids.map((one) => one.id),
    suggested: lightestHolderOf(holders, loads),
  };
}

/** Projects waiting on the company itself: how many, and the one waiting since longest. */
export async function blockedOnUsOf(
  tx: DbTransaction,
  tenantId: string,
  scope: SQL | undefined,
): Promise<{
  count: number;
  oldest: { projectId: string; name: string | null; startedOn: CalendarDate } | null;
}> {
  const [row] = await tx
    .select({
      total: sql<number>`(count(*) over ())::int`,
      projectId: project.id,
      name: customer.name,
      startedOn: projectBlocker.startedOn,
    })
    .from(projectBlocker)
    .innerJoin(
      project,
      and(eq(project.id, projectBlocker.projectId), eq(project.tenantId, projectBlocker.tenantId)),
    )
    .innerJoin(
      customer,
      and(eq(customer.id, project.customerId), eq(customer.tenantId, project.tenantId)),
    )
    .where(
      and(
        eq(projectBlocker.tenantId, tenantId),
        eq(projectBlocker.party, 'company'),
        isNull(projectBlocker.endedAt),
        scope,
      ),
    )
    .orderBy(asc(projectBlocker.startedOn), asc(projectBlocker.openedAt), asc(projectBlocker.id))
    .limit(1);
  if (row === undefined) return { count: 0, oldest: null };
  const { total, ...oldest } = row;
  return { count: total, oldest };
}

/** How many leads "waiting longest" names: the top few, never a threshold. */
const WAITING_SHOWN = 3;

/**
 * The active leads waiting longest in their current funnel stage: since the last funnel move into
 * that stage, else since the lead was made — a parking spell never restarts the count.
 */
export async function waitingLongestOf(
  tx: DbTransaction,
  tenantId: string,
  scope: SQL,
): Promise<{ leadId: string; name: string | null; stage: LeadStage; since: Date }[]> {
  const enteredStage = sql<Date>`coalesce((select max(${leadStageTransition.movedAt}) from ${leadStageTransition} where ${leadStageTransition.tenantId} = ${lead.tenantId} and ${leadStageTransition.leadId} = ${lead.id} and ${leadStageTransition.moveKind} = 'funnel_stage' and ${leadStageTransition.toStage} = ${lead.stage}), ${lead.createdAt})`;
  const rows = await tx
    .select({ leadId: lead.id, name: customer.name, stage: lead.stage, since: enteredStage })
    .from(lead)
    .innerJoin(customer, leadCustomerJoin)
    .where(and(eq(lead.tenantId, tenantId), activeLead, scope))
    .orderBy(asc(enteredStage), asc(lead.id))
    .limit(WAITING_SHOWN);
  // A raw subquery's timestamp arrives as text: the driver maps only typed columns.
  return rows.map((row) => ({ ...row, since: new Date(row.since) }));
}

/** The reader's own open tasks past due on active leads they may see. */
export async function myOverdueTasksOf(
  tx: DbTransaction,
  tenantId: string,
  actorId: string,
  scope: SQL,
  now: number,
): Promise<number> {
  const [row] = await tx
    .select({ count: count() })
    .from(task)
    .innerJoin(lead, and(eq(lead.id, task.leadId), eq(lead.tenantId, task.tenantId)))
    .where(
      and(
        eq(task.tenantId, tenantId),
        eq(task.assigneeUserId, actorId),
        eq(task.status, 'open'),
        lt(task.dueAt, new Date(now)),
        activeLead,
        scope,
      ),
    );
  return row?.count ?? 0;
}

/**
 * Proposals shared and not yet opened: how many, and the one waiting longest — what
 * *Open* opens. One leaves at its link's first open, since the read is of what stands, not a mark.
 */
export async function proposalsUnopenedOf(
  tx: DbTransaction,
  tenantId: string,
  deals: SQL,
): Promise<{
  readonly count: number;
  readonly oldest: {
    readonly proposalId: string;
    readonly name: string | null;
    readonly sharedAt: Date;
  } | null;
}> {
  const waiting = await unopenedProposals(tx, tenantId, deals);
  const first = waiting.oldest;
  if (first === null) return { count: 0, oldest: null };
  const [named] = await tx
    .select({ name: customer.name })
    .from(lead)
    .innerJoin(customer, leadCustomerJoin)
    .where(and(eq(lead.tenantId, tenantId), eq(lead.id, first.dealId)));
  return {
    count: waiting.count,
    oldest: { proposalId: first.proposalId, name: named?.name ?? null, sharedAt: first.sharedAt },
  };
}
