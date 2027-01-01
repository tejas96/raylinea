import { Inject, Injectable } from '@nestjs/common';
import { type Db, invitation } from '@raylinea/db';
import { invitationStatus, type UiLanguage } from '@raylinea/domain';
import { eq } from 'drizzle-orm';
import { ADMIN_DB } from '../../common/db/admin.token';
import {
  activeOwnersOf,
  type NoticeWords,
  recordNotificationsTo,
} from '../notification/notification.public';
import { lifeOf, lockedByToken } from './invitation.admin.repository';

/** The words of the notice an answer raises, in each language. */
export type WordsIn = (language: UiLanguage) => NoticeWords;

export interface DeclineOutcome {
  readonly outcome: 'done' | 'not-found' | 'not-pending';
}
export interface ReinviteOutcome {
  readonly outcome: 'done' | 'not-found' | 'not-expired';
}

/**
 * The invited person's two answers, on the admin pool because the
 * person holds no membership. Each answer and the notice it raises commit together, and
 * each is written once: a repeat answers as the first did and tells nobody again.
 */
@Injectable()
export class InvitationAnswersAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** The wrong person got the invite: it is voided, and the company's EPC Owners are told. */
  async decline(tokenHash: string, now: number, wordsIn: WordsIn): Promise<DeclineOutcome> {
    return this.db.transaction(async (tx) => {
      const row = await lockedByToken(tx, tokenHash);
      if (!row) return { outcome: 'not-found' };
      if (row.status === 'declined') return { outcome: 'done' };
      if (invitationStatus(lifeOf(row), now) !== 'pending') return { outcome: 'not-pending' };
      await tx
        .update(invitation)
        .set({ status: 'declined', declinedAt: new Date(now) })
        .where(eq(invitation.id, row.id));
      const owners = await activeOwnersOf(tx, row.tenantId);
      await recordNotificationsTo(tx, owners, aboutThe(row, 'invite_declined', now), wordsIn);
      return { outcome: 'done' };
    });
  }

  /**
   * The link ran out: the one-tap ask, stamped once. It tells the person who sent the invite while
   * they are still one of the company's EPC Owners — only an owner can send a new one — and every
   * active EPC Owner otherwise, the recipient of last resort, so the ask never reaches nobody.
   */
  async requestReinvite(
    tokenHash: string,
    now: number,
    wordsIn: WordsIn,
  ): Promise<ReinviteOutcome> {
    return this.db.transaction(async (tx) => {
      const row = await lockedByToken(tx, tokenHash);
      if (!row) return { outcome: 'not-found' };
      if (invitationStatus(lifeOf(row), now) !== 'expired') return { outcome: 'not-expired' };
      if (row.reinviteRequestedAt !== null) return { outcome: 'done' };
      await tx
        .update(invitation)
        .set({ reinviteRequestedAt: new Date(now) })
        .where(eq(invitation.id, row.id));
      const owners = await activeOwnersOf(tx, row.tenantId);
      const inviter = owners.filter((owner) => owner.userId === row.inviterUserId);
      await recordNotificationsTo(
        tx,
        inviter.length > 0 ? inviter : owners,
        aboutThe(row, 'reinvite_requested', now),
        wordsIn,
      );
      return { outcome: 'done' };
    });
  }
}

function aboutThe(
  row: { readonly id: string; readonly tenantId: string },
  type: 'invite_declined' | 'reinvite_requested',
  now: number,
) {
  return {
    tenantId: row.tenantId,
    type,
    subjectKind: 'invitation' as const,
    subjectRef: row.id,
    emittedAt: new Date(now),
  };
}
