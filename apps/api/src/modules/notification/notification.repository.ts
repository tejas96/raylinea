import { Inject, Injectable } from '@nestjs/common';
import type { Notification, Paginated } from '@raylinea/contracts';
import { notification, type TenantPool } from '@raylinea/db';
import { and, count, desc, eq, gte, isNull, lte } from 'drizzle-orm';
import { TENANT_DB } from '../../common/db/tenant.token';

/** The columns the wire declares, in one place: a read and a mark-read return the same shape. */
const wireColumns = {
  id: notification.id,
  type: notification.type,
  subjectKind: notification.subjectKind,
  subjectRef: notification.subjectRef,
  title: notification.title,
  body: notification.body,
  language: notification.language,
  emittedAt: notification.emittedAt,
  readAt: notification.readAt,
};

type StoredRow = Pick<typeof notification.$inferSelect, keyof typeof wireColumns>;

/**
 * Which of a person's rows the centre reads. `since` is the horizon, so every
 * centre read stays a bounded range on the `(tenant, recipient, emitted_at)` index.
 */
export interface CentreView {
  readonly since: Date;
  readonly unreadOnly: boolean;
}

function centreRows(tenantId: string, recipientUserRef: string, view: CentreView) {
  return and(
    eq(notification.tenantId, tenantId),
    eq(notification.recipientUserRef, recipientUserRef),
    gte(notification.emittedAt, view.since),
    view.unreadOnly ? isNull(notification.readAt) : undefined,
  );
}

/**
 * A person's own notifications, inside their own company. The runtime pool
 * under the table's policy, with BOTH predicates in the query as well — tenancy is defence in
 * depth, and the recipient predicate is what makes "own" mean own rather than the company's.
 */
@Injectable()
export class NotificationRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  async inbox(
    tenantId: string,
    recipientUserRef: string,
    view: CentreView,
    page: { limit: number; offset: number },
  ): Promise<Paginated<Notification>> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const where = centreRows(tenantId, recipientUserRef, view);
      const rows = await tx
        .select(wireColumns)
        .from(notification)
        .where(where)
        // Newest first, over the (tenant_id, recipient_user_ref, emitted_at desc) index; the id
        // breaks a tie so a page boundary cannot show one item twice and hide another.
        .orderBy(desc(notification.emittedAt), desc(notification.id))
        .limit(page.limit)
        .offset(page.offset);
      const [total] = await tx.select({ n: count() }).from(notification).where(where);
      return { items: rows.map(onTheWire), totalCount: total?.n ?? 0 };
    });
  }

  /** The bell's count — unread inside the horizon, over the same rows the list reads. */
  async unreadCount(tenantId: string, recipientUserRef: string, since: Date): Promise<number> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [total] = await tx
        .select({ n: count() })
        .from(notification)
        .where(centreRows(tenantId, recipientUserRef, { since, unreadOnly: true }));
      return total?.n ?? 0;
    });
  }

  /**
   * Marks read every unread row emitted no later than `seenThrough`, and answers how many. The
   * bound is what keeps an item that landed after the reader's list rendered unread; the view's
   * `isNull(readAt)` is what keeps it up only and set once.
   */
  async markAllRead(
    tenantId: string,
    recipientUserRef: string,
    since: Date,
    seenThrough: Date,
    readAt: Date,
  ): Promise<number> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const marked = await tx
        .update(notification)
        .set({ readAt })
        .where(
          and(
            centreRows(tenantId, recipientUserRef, { since, unreadOnly: true }),
            lte(notification.emittedAt, seenThrough),
          ),
        )
        .returning({ id: notification.id });
      return marked.length;
    });
  }

  /**
   * Marks one read, up only and once. `isNull(readAt)` is what makes it set-once: a
   * second call matches no row, so the first moment stands and nothing un-reads. A record that
   * was already read is not an error — the caller reads it back and returns it unchanged.
   */
  async markRead(
    tenantId: string,
    recipientUserRef: string,
    id: string,
    readAt: Date,
  ): Promise<Notification | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const mine = and(
        eq(notification.id, id),
        eq(notification.tenantId, tenantId),
        eq(notification.recipientUserRef, recipientUserRef),
      );
      const [updated] = await tx
        .update(notification)
        .set({ readAt })
        .where(and(mine, isNull(notification.readAt)))
        .returning(wireColumns);
      const row = updated ?? (await tx.select(wireColumns).from(notification).where(mine)).at(0);
      return row === undefined ? null : onTheWire(row);
    });
  }
}

/** Instants cross the wire as ISO strings; the columns hold them as instants. */
function onTheWire(row: StoredRow): Notification {
  return {
    ...row,
    emittedAt: row.emittedAt.toISOString(),
    readAt: row.readAt?.toISOString() ?? null,
  };
}
