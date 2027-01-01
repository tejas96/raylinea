import { type DbTransaction, proposal } from '@raylinea/db/studio';
import { PROPOSAL_STATUSES_ON_A_LINK, type ProposalStatusFacts } from '@raylinea/domain';
import { proposalNumberOf } from '@raylinea/domain/server';
import type { Act } from '@raylinea/server/auth/session-context';
import { and, eq, inArray, ne } from 'drizzle-orm';
import type { ProposalRecord } from './proposals.facts.repository';

/*
 * What a share or a withdrawal does to the proposals of its deal: its own row, and the older one it
 * replaces — each inside the act's transaction, after the deal and the proposal are held.
 */

export const numberOf = (stored: ProposalRecord): string | null =>
  stored.number === null ? null : proposalNumberOf(stored.number);

/**
 * The proposal goes live: its newest version is the one the customer reads, with no open and no
 * answer yet, and every other proposal of the deal is replaced by it.
 */
export async function takeItsPlace(
  tx: DbTransaction,
  tenantId: string,
  stored: ProposalRecord,
  next: ProposalStatusFacts,
  act: Act,
): Promise<void> {
  const now = new Date(act.now);
  await tx
    .update(proposal)
    .set({
      status: next.status,
      sharedVersion: next.sharedVersion,
      sharedAt: now,
      openedAt: null,
      answer: null,
      answeredAt: null,
      updatedAt: now,
      updatedBy: act.actorUserId,
    })
    .where(and(eq(proposal.tenantId, tenantId), eq(proposal.id, stored.id)));
  await supersedeOthers(tx, tenantId, stored);
}

/** A newer proposal went live: every other one on the deal that a link served is replaced. */
async function supersedeOthers(
  tx: DbTransaction,
  tenantId: string,
  stored: ProposalRecord,
): Promise<void> {
  await tx
    .update(proposal)
    .set({ status: 'superseded' })
    .where(
      and(
        eq(proposal.tenantId, tenantId),
        eq(proposal.dealId, stored.dealId),
        ne(proposal.id, stored.id),
        inArray(proposal.status, [...PROPOSAL_STATUSES_ON_A_LINK]),
      ),
    );
}

/** Whether another proposal on the deal is still with the customer — its follow-up then stays. */
export async function anotherIsLive(
  tx: DbTransaction,
  tenantId: string,
  stored: ProposalRecord,
): Promise<boolean> {
  const [other] = await tx
    .select({ id: proposal.id })
    .from(proposal)
    .where(
      and(
        eq(proposal.tenantId, tenantId),
        eq(proposal.dealId, stored.dealId),
        ne(proposal.id, stored.id),
        inArray(proposal.status, [...PROPOSAL_STATUSES_ON_A_LINK]),
      ),
    )
    .limit(1);
  return other !== undefined;
}
