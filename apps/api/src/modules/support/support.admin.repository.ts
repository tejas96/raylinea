import { Inject, Injectable } from '@nestjs/common';
import { companyProfile, type Db, membership, supportMessage } from '@raylinea/db';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { systemActor } from '../../common/auth/actor';
import { ADMIN_DB } from '../../common/db/admin.token';
import { recordEvent } from '../../common/events/event.repository';
import { outboxIdsOf } from '../../common/temporal/outbox.repository';

/** The side of whoever runs the product: the words of every company, and the answers to them. */
@Injectable()
export class SupportAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** What nobody answered yet, the longest waiting first. */
  async listOpen() {
    return this.db
      .select({
        id: supportMessage.id,
        sentAt: supportMessage.sentAt,
        companyName: companyProfile.brandName,
        memberName: membership.name,
        page: supportMessage.page,
        language: supportMessage.language,
        text: supportMessage.text,
      })
      .from(supportMessage)
      .innerJoin(companyProfile, eq(companyProfile.tenantId, supportMessage.tenantId))
      .innerJoin(membership, eq(membership.id, supportMessage.memberId))
      .where(isNull(supportMessage.answeredAt))
      .orderBy(asc(supportMessage.sentAt), asc(supportMessage.id));
  }

  /** The handoffs that the answer asks for, or `null` where it is answered already or not there. */
  async answer(id: string, answer: string): Promise<readonly string[] | null> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(supportMessage)
        .set({ answer, answeredAt: new Date() })
        .where(and(eq(supportMessage.id, id), isNull(supportMessage.answeredAt)))
        .returning({ companyId: supportMessage.tenantId, memberId: supportMessage.memberId });
      if (row === undefined) return null;
      const [member] = await tx
        .select({ name: membership.name })
        .from(membership)
        .where(eq(membership.id, row.memberId));
      await recordEvent(tx, systemActor(row.companyId), {
        type: 'support.answered',
        subject: { id: row.memberId, label: member?.name ?? null },
      });
      return outboxIdsOf(tx);
    });
  }
}
