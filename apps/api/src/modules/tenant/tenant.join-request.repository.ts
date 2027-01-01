import { Inject, Injectable } from '@nestjs/common';
import { notification, type TenantPool } from '@raylinea/db';
import type { TenantQuietHours, UiLanguage } from '@raylinea/domain';
import { activeOwnersOf } from '@raylinea/server/db/members.repository';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq, inArray } from 'drizzle-orm';
import { type NoticeWords, recordNotificationsTo } from '../notification/notification.public';

/**
 * The join request's write, inside the MATCHED company's own transaction: the asker
 * belongs to no company, so the company is the one the request reaches, and RLS holds every read
 * and write to it.
 */
@Injectable()
export class JoinRequestRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * One `join_requested` to each active EPC Owner who does not already hold this asker's request,
   * in that owner's language; answers the new records' ids. An owner who holds one is skipped, so
   * asking again writes nothing.
   */
  async notifyOwners(
    tenantId: string,
    askerUserId: string,
    wordsIn: (language: UiLanguage) => NoticeWords,
    quietHours: TenantQuietHours,
    now: Date,
  ): Promise<string[]> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const owners = await activeOwnersOf(tx, tenantId);
      if (owners.length === 0) return [];
      const asked = await tx
        .select({ recipient: notification.recipientUserRef })
        .from(notification)
        .where(
          and(
            eq(notification.tenantId, tenantId),
            inArray(
              notification.recipientUserRef,
              owners.map((owner) => owner.userId),
            ),
            eq(notification.type, 'join_requested'),
            eq(notification.subjectRef, askerUserId),
          ),
        );
      const alreadyAsked = new Set(asked.map((row) => row.recipient));
      return recordNotificationsTo(
        tx,
        owners.filter((one) => !alreadyAsked.has(one.userId)),
        {
          tenantId,
          type: 'join_requested',
          subjectKind: 'user_account',
          subjectRef: askerUserId,
          emittedAt: now,
        },
        wordsIn,
        quietHours,
      );
    });
  }
}
