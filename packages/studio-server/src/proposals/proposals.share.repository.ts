import { Inject, Injectable } from '@nestjs/common';
import { type DbTransaction, proposal, proposalShare, type TenantPool } from '@raylinea/db/studio';
import {
  type ProposalActRefusal,
  type ProposalStatusFacts,
  type ShareChannel,
  shareProposal,
  withdrawProposal,
} from '@raylinea/domain';
import { memberAct, recordAuditEntry } from '@raylinea/server/audit';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq } from 'drizzle-orm';
import { dealHost } from '../deal/deal.public';
import {
  dealIdOfProposal,
  type ProposalRecord,
  proposalInScope,
} from './proposals.facts.repository';
import { ProposalLinksRegistry } from './proposals.links.repository';
import { anotherIsLive, numberOf, takeItsPlace } from './proposals.share-effects.repository';

export type ShareOutcome =
  /** `followUpAt` is `null` when the share raised no follow-up (a version already answered). */
  | { readonly outcome: 'shared'; readonly followUpAt: Date | null }
  | { readonly outcome: 'not-found' }
  | { readonly outcome: 'refused'; readonly refusal: ProposalActRefusal };

export type WithdrawOutcome =
  | { readonly outcome: 'withdrawn' | 'not-found' }
  | { readonly outcome: 'refused'; readonly refusal: ProposalActRefusal };

/** What one share carries. */
export interface ShareAsk {
  readonly channel: ShareChannel;
  readonly capturedAt: Date;
  /** When the follow-up falls due: two days after this share. */
  readonly followUpAt: Date;
  /** Why the newest version may not go out, as its own pins read now; `null` lets it. */
  blockedBy(stored: ProposalRecord): ProposalActRefusal | null;
}

export function statusFactsOf(stored: ProposalRecord): ProposalStatusFacts {
  return {
    status: stored.status,
    latestVersion: stored.latestVersion,
    sharedVersion: stored.sharedVersion,
    answer: stored.answer,
  };
}

/**
 * Sharing and withdrawing: each a person's act, decided by
 * domain's status machine and written with everything it sets moving — the older proposal it
 * replaces, the customer's link on the first share and the audit entry — and told to the host, in
 * one transaction. A share is a tap, never a delivery.
 */
@Injectable()
export class ProposalsShareRepository {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TENANT_DB) private readonly db: TenantPool,
    @Inject(ProposalLinksRegistry) private readonly links: ProposalLinksRegistry,
  ) {}

  share(reader: Reader, proposalId: string, ask: ShareAsk, act: Act): Promise<ShareOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const held = await this.heldFor(tx, reader, proposalId);
      if (held === null) return { outcome: 'not-found' };
      const { deal, stored } = held;
      const result = shareProposal(statusFactsOf(stored), deal);
      if (result.kind === 'refused') return { outcome: 'refused', refusal: result.refusal };
      const blocked = result.goesLive ? ask.blockedBy(stored) : null;
      if (blocked !== null) return { outcome: 'refused', refusal: blocked };
      const version = result.next.sharedVersion;
      if (version === null) throw new Error('a share left its proposal with no shared version');
      const now = new Date(act.now);
      if (result.goesLive) await takeItsPlace(tx, tenantId, stored, result.next, act);
      await tx.insert(proposalShare).values({
        tenantId,
        proposalId,
        version,
        channel: ask.channel,
        sharedAt: now,
        sharedBy: act.actorUserId,
      });
      await recordAuditEntry(
        tx,
        memberAct(
          'proposals.proposal_shared',
          tenantId,
          { kind: 'proposal', ref: proposalId },
          act,
        ),
      );
      // A share again of a version the customer already answered chases nobody.
      const followUpAt = result.awaitsAnswer ? ask.followUpAt : null;
      await dealHost().sent(
        tx,
        deal,
        { proposalId, number: numberOf(stored), version, channel: ask.channel, followUpAt },
        { ...act, capturedAt: ask.capturedAt },
      );
      // Every share, not the first alone: a customer whose link was revoked is minted a new one. After
      // the host has heard of the share, so a quiet deal is woken by the person and not by the link.
      await this.links.mintForCustomer(tx, deal, { userId: act.actorUserId, at: now });
      return { outcome: 'shared', followUpAt };
    });
  }

  /** A person withdraws their proposal: nothing withdraws by itself, and the deal does not move. */
  withdraw(
    reader: Reader,
    proposalId: string,
    capturedAt: Date,
    act: Act,
  ): Promise<WithdrawOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const held = await this.heldFor(tx, reader, proposalId);
      if (held === null) return { outcome: 'not-found' };
      const { deal, stored } = held;
      const result = withdrawProposal(statusFactsOf(stored), deal);
      if (result.kind === 'refused') return { outcome: 'refused', refusal: result.refusal };
      const now = new Date(act.now);
      await tx
        .update(proposal)
        .set({ status: result.next.status, updatedAt: now, updatedBy: act.actorUserId })
        .where(and(eq(proposal.tenantId, tenantId), eq(proposal.id, proposalId)));
      await recordAuditEntry(
        tx,
        memberAct(
          'proposals.proposal_withdrawn',
          tenantId,
          { kind: 'proposal', ref: proposalId },
          act,
        ),
      );
      const lastOne = !(await anotherIsLive(tx, tenantId, stored));
      await dealHost().takenBack(
        tx,
        deal,
        { proposalId, number: numberOf(stored), lastOne },
        { ...act, capturedAt },
      );
      return { outcome: 'withdrawn' };
    });
  }

  /** The deal held, then its proposal — the order every proposal write takes them in. */
  private async heldFor(tx: DbTransaction, reader: Reader, proposalId: string) {
    const dealId = await dealIdOfProposal(tx, reader.tenantId, proposalId);
    if (dealId === null) return null;
    const deal = await dealHost().hold(tx, reader, dealId);
    if (deal === null) return null;
    const stored = await proposalInScope(tx, reader, proposalId, true);
    return stored === null ? null : { deal, stored };
  }
}
