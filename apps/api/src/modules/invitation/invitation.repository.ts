import { Inject, Injectable } from '@nestjs/common';
import { inviteMessageWorkflow } from '@raylinea/contracts/workflows';
import { invitation, type TenantPool, type TenantScopedDb } from '@raylinea/db';
import {
  type InvitationStatus,
  invitationExpiresAt,
  invitationsSince,
  inviteCapReached,
} from '@raylinea/domain';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import { type CreationKey, type Keyed, replayOf } from '../../common/creation-key';
import { lockCreationKey } from '../../common/db/creation-key-lock';
import { TENANT_DB } from '../../common/db/tenant.token';
import { recordOutboxEvent } from '../../common/temporal/outbox.repository';
import { memberAct, recordAuditEntry } from '../audit/audit.public';
import {
  hasLiveInvite,
  isOnTeam,
  type MessageFacts,
  messageFacts,
  sentSince,
  statusPredicate,
} from './invitation.send.repository';

export interface InvitationRow {
  readonly id: string;
  readonly inviteeName: string;
  readonly phoneE164: string;
  /** As stored; what it is NOW is domain's reading of this against the clock. */
  readonly status: InvitationStatus;
  readonly inviterUserId: string;
  readonly sentAt: Date;
  readonly expiresAt: Date;
}

/**
 * The invite as the sender composed it, under the id the service minted: the link's secret is
 * made from that id, and arrives already hashed.
 */
export interface InviteToSend {
  readonly id: string;
  readonly inviteeName: string;
  readonly phoneE164: string;
  readonly tokenHash: string;
}

/** The invite a send stands on, and the handoff its commit owes a start — none for a replay. */
export interface SentInvite {
  readonly invitation: InvitationRow;
  readonly eventId: string | null;
}

/**
 * How a send ended: the invite as it now stands, or the one reason nothing
 * was sent — the phone is already on this team, a live invite already went to it, or the day's
 * cap is reached.
 */
export type CreateOutcome =
  | Keyed<SentInvite>
  | { readonly outcome: 'already-member' | 'already-invited' | 'capped' };

export type RevokeOutcome =
  | { readonly outcome: 'done'; readonly invitation: InvitationRow }
  | { readonly outcome: 'not-found' | 'not-pending' };

/**
 * The tenant side of an invitation, on the runtime pool inside the tenant transaction: the send,
 * the Team list and the revoke. The landing side, which crosses tenancy, is the admin repository
 * beside this one.
 */
@Injectable()
export class InvitationRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * The send, in ONE tenant transaction under the tenant lock: the three checks, the row, the
   * entry, and — last — the handoff of the text, which the worker's run sends only once this
   * commits, so no link leaves for an invite the store does not hold. A send retried with its key
   * answers with the invite the first send made, BEFORE the checks — which would otherwise call
   * that invite "already invited" — and hands off nothing again.
   */
  async create(
    tenantId: string,
    invite: InviteToSend,
    act: Act,
    key: CreationKey | null,
    eventId: string,
  ): Promise<CreateOutcome> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if (key !== null) {
        await lockCreationKey(tx, key);
        const earlier = await madeWithKey(tx, tenantId, key);
        if (earlier !== null) return earlier;
      }
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${tenantId}))`);
      if (await isOnTeam(tx, tenantId, invite.phoneE164)) return { outcome: 'already-member' };
      if (await hasLiveInvite(tx, tenantId, invite.phoneE164, act.now)) {
        return { outcome: 'already-invited' };
      }
      if (inviteCapReached(await sentSince(tx, tenantId, invitationsSince(act.now)))) {
        return { outcome: 'capped' };
      }
      const [row] = await tx
        .insert(invitation)
        .values({
          id: invite.id,
          tenantId,
          inviterUserId: act.actorUserId,
          inviteeName: invite.inviteeName,
          inviteePhoneE164: invite.phoneE164,
          tokenHash: invite.tokenHash,
          status: 'pending',
          sentAt: new Date(act.now),
          expiresAt: new Date(invitationExpiresAt(act.now)),
          creationKey: key?.key,
          creationFingerprint: key?.fingerprint,
        })
        .returning(invitationColumns());
      if (!row) throw new Error('invitation insert returned no row');
      await recordAuditEntry(
        tx,
        memberAct('team.invite_sent', tenantId, { kind: 'invitation', ref: row.id }, act),
      );
      await recordOutboxEvent(tx, tenantId, inviteMessageWorkflow, {
        eventId,
        tenantId,
        invitationId: row.id,
      });
      return { outcome: 'created', row: { invitation: row, eventId } };
    });
  }

  /** What the invite's text needs, while the invite is still pending; otherwise none is owed. */
  async awaitingMessage(
    tenantId: string,
    invitationId: string,
    now: number,
  ): Promise<MessageFacts | null> {
    return this.db.withTenantTransaction(tenantId, (tx) =>
      messageFacts(tx, tenantId, invitationId, now),
    );
  }

  /** The Team list, newest first; the count runs over the SAME where. */
  async list(
    tenantId: string,
    filter: { status?: InvitationStatus },
    page: { limit: number; offset: number },
    now: number,
  ): Promise<{ items: InvitationRow[]; totalCount: number }> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const where = and(eq(invitation.tenantId, tenantId), statusPredicate(filter.status, now));
      const items = await tx
        .select(invitationColumns())
        .from(invitation)
        .where(where)
        .orderBy(desc(invitation.sentAt), desc(invitation.id))
        .limit(page.limit)
        .offset(page.offset);
      const [total] = await tx.select({ n: count() }).from(invitation).where(where);
      return { items, totalCount: total?.n ?? 0 };
    });
  }

  /**
   * Withdraws an invitation the store still holds as pending, run out or not: the link stops
   * landing and the record stays. Anything already answered has nothing to withdraw.
   * A revoked one is the same act repeated — a retry — and answers the invite, writing nothing.
   */
  async revoke(tenantId: string, id: string, act: Act): Promise<RevokeOutcome> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .update(invitation)
        .set({ status: 'revoked', revokedAt: new Date(act.now) })
        .where(
          and(
            eq(invitation.tenantId, tenantId),
            eq(invitation.id, id),
            eq(invitation.status, 'pending'),
          ),
        )
        .returning(invitationColumns());
      if (!row) return refusalFor(tx, tenantId, id);
      await recordAuditEntry(
        tx,
        memberAct('team.invite_revoked', tenantId, { kind: 'invitation', ref: id }, act),
      );
      return { outcome: 'done', invitation: row };
    });
  }
}

/**
 * Why a revoke touched nothing: no such invite in this company, one already revoked — the retry,
 * answered with the invite — or one already answered by the invitee.
 */
async function refusalFor(
  tx: TenantScopedDb,
  tenantId: string,
  id: string,
): Promise<RevokeOutcome> {
  const [row] = await tx
    .select(invitationColumns())
    .from(invitation)
    .where(and(eq(invitation.tenantId, tenantId), eq(invitation.id, id)))
    .limit(1);
  if (!row) return { outcome: 'not-found' };
  if (row.status !== 'revoked') return { outcome: 'not-pending' };
  return { outcome: 'done', invitation: row };
}

/** The invite an earlier send with this key made, read as that send's answer — or none. */
async function madeWithKey(
  tx: TenantScopedDb,
  tenantId: string,
  key: CreationKey,
): Promise<Keyed<SentInvite> | null> {
  const [made] = await tx
    .select({ ...invitationColumns(), fingerprint: invitation.creationFingerprint })
    .from(invitation)
    .where(and(eq(invitation.tenantId, tenantId), eq(invitation.creationKey, key.key)))
    .limit(1);
  if (!made) return null;
  const { fingerprint, ...row } = made;
  return replayOf({ invitation: row, eventId: null }, fingerprint, key);
}

function invitationColumns() {
  return {
    id: invitation.id,
    inviteeName: invitation.inviteeName,
    phoneE164: invitation.inviteePhoneE164,
    status: invitation.status,
    inviterUserId: invitation.inviterUserId,
    sentAt: invitation.sentAt,
    expiresAt: invitation.expiresAt,
  };
}
