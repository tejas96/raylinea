import { type DbTransaction, lead } from '@raylinea/db';
import {
  type LeadLifecycle,
  leadAfterProposal,
  PROPOSAL_TASK_PROVENANCES,
  type ProposalNews,
} from '@raylinea/domain';
import { activeMemberOf, companyOwner } from '@raylinea/server/db/members.repository';
import type { DealHost, DealRef } from '@raylinea/studio-server/deal';
import { and, eq } from 'drizzle-orm';
import { personOf } from './crm.lead-lock.repository';
import {
  closeTasksRaisedBy,
  moveTaskDue,
  openTaskRaisedBy,
  raiseTask,
} from './crm.raised-tasks.repository';
import {
  type ActivityActorRef,
  leadLifecycleColumns,
  recordActivity,
  recordLeadMoves,
} from './crm.timeline.repository';
import { lifecycleOf } from './internal/lead-lifecycle';

/*
 * What the CRM does when it is told what a person did to a proposal: the lead's stage, its
 * follow-up task and its timeline — each on the CALLER's transaction, with the lead held.
 */

/** The deal as a timeline entry and a move name it. */
export const entryOn = (deal: DealRef) => ({
  tenantId: deal.tenantId,
  customerId: deal.customerId,
  leadId: deal.id,
});

/** Where the held lead stands now. */
export async function lifecycleNow(tx: DbTransaction, deal: DealRef): Promise<LeadLifecycle> {
  const [row] = await tx
    .select(leadLifecycleColumns)
    .from(lead)
    .where(and(eq(lead.tenantId, deal.tenantId), eq(lead.id, deal.id)));
  if (row === undefined) throw new Error(`lead ${deal.id} is not in its own company`);
  return lifecycleOf(row);
}

/** The lead after the news: woken if parked, moved forward where it was behind. Answers what it raises. */
export async function moveLead(
  tx: DbTransaction,
  deal: DealRef,
  news: ProposalNews,
  actor: ActivityActorRef,
  at: Date,
) {
  const before = await lifecycleNow(tx, deal);
  const after = leadAfterProposal(before, news);
  if (after.transitions.length > 0) await recordLeadMoves(tx, entryOn(deal), after, actor, at);
  return { ownerId: before.ownerId, raisesTask: after.raisesTask };
}

export const generated: DealHost['generated'] = async (tx, deal, made, by) => {
  await recordActivity(tx, {
    ...entryOn(deal),
    kind: 'proposal_generated',
    body: {
      proposalId: made.proposalId,
      number: made.number,
      version: made.version,
      payable: made.payable,
    },
    actor: personOf(by),
    capturedAt: by.capturedAt,
  });
};

/**
 * The lead holds one open proposal follow-up: raised by the first share, moved by a later one, and
 * always with who holds the lead now — its owner while active, else the EPC Owner, else who shared.
 */
export const sent: DealHost['sent'] = async (tx, deal, version, by) => {
  const { tenantId } = deal;
  const { ownerId } = await moveLead(tx, deal, 'shared', personOf(by), by.capturedAt);
  if (version.followUpAt !== null) {
    const owner = ownerId === null ? null : await activeMemberOf(tx, tenantId, ownerId);
    const assigneeUserId =
      owner?.userId ?? (await companyOwner(tx, tenantId))?.userId ?? by.actorUserId;
    const dueAt = version.followUpAt;
    const open = await openTaskRaisedBy(tx, tenantId, deal.id, ['proposal_shared']);
    if (open !== null) await moveTaskDue(tx, tenantId, open.id, { dueAt, assigneeUserId });
    else {
      await raiseTask(tx, {
        tenantId,
        leadId: deal.id,
        assigneeUserId,
        kind: 'follow_up',
        provenance: 'proposal_shared',
        dueAt,
        raisedBy: by.actorUserId,
        at: new Date(by.now),
      });
    }
  }
  await recordActivity(tx, {
    ...entryOn(deal),
    kind: 'proposal_shared',
    body: {
      proposalId: version.proposalId,
      number: version.number,
      version: version.version,
      channel: version.channel,
    },
    actor: personOf(by),
    capturedAt: by.capturedAt,
  });
};

export const takenBack: DealHost['takenBack'] = async (tx, deal, proposal, by) => {
  if (proposal.lastOne) {
    await closeTasksRaisedBy(tx, deal.tenantId, deal.id, PROPOSAL_TASK_PROVENANCES);
  }
  await recordActivity(tx, {
    ...entryOn(deal),
    kind: 'proposal_withdrawn',
    body: { proposalId: proposal.proposalId, number: proposal.number, cause: 'person' },
    actor: personOf(by),
    capturedAt: by.capturedAt,
  });
};

export const linkChanged: DealHost['linkChanged'] = async (tx, deal, link, by) => {
  await recordActivity(tx, {
    ...entryOn(deal),
    kind: 'customer_link_changed',
    body: { linkId: link.linkId, label: link.label, change: link.change },
    actor: { kind: 'person', userId: by.userId },
    capturedAt: by.at,
  });
};
