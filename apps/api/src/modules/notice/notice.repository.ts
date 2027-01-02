import type { PaginationQuery } from '@raylinea/contracts';
import { membership, notice, tenant } from '@raylinea/db';
import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export type NoticeRow = typeof notice.$inferSelect;

const ownOf = ({ companyId, memberId }: Actor) =>
  and(eq(notice.tenantId, companyId), eq(notice.membershipId, memberId));

export async function listNotices(
  tx: CompanyTx,
  actor: Actor,
  { limit, page, only }: PaginationQuery & { readonly only: 'all' | 'unread' },
): Promise<{ rows: NoticeRow[]; totalCount: number }> {
  const where = and(ownOf(actor), only === 'unread' ? isNull(notice.readAt) : undefined);
  const [rows, totalCount] = await Promise.all([
    tx
      .select()
      .from(notice)
      .where(where)
      .orderBy(desc(notice.createdAt), desc(notice.id))
      .limit(limit)
      .offset((page - 1) * limit),
    tx.$count(notice, where),
  ]);
  return { rows, totalCount };
}

export function countUnread(tx: CompanyTx, actor: Actor): Promise<number> {
  return Promise.resolve(tx.$count(notice, and(ownOf(actor), isNull(notice.readAt))));
}

/** One notice read, or the shared 404. Read twice, it keeps its first time. */
export async function markRead(tx: CompanyTx, actor: Actor, id: string): Promise<void> {
  const mine = and(ownOf(actor), eq(notice.id, id));
  foundOne(await tx.select({ id: notice.id }).from(notice).where(mine));
  await tx
    .update(notice)
    .set({ readAt: new Date() })
    .where(and(mine, isNull(notice.readAt)));
}

export async function markAllRead(tx: CompanyTx, actor: Actor): Promise<void> {
  await tx
    .update(notice)
    .set({ readAt: new Date() })
    .where(and(ownOf(actor), isNull(notice.readAt)));
}

/** The company's market, by which a mail writes a day. */
export async function readMarketCode(tx: CompanyTx, companyId: string): Promise<string | null> {
  const [company] = await tx
    .select({ marketCode: tenant.marketCode })
    .from(tenant)
    .where(eq(tenant.id, companyId));
  return company?.marketCode ?? null;
}

/** The active ones of the members, with what each has switched off. */
export function readReaders(tx: CompanyTx, companyId: string, ids: readonly string[]) {
  return tx
    .select({
      id: membership.id,
      muted: membership.mutedNotices,
      mailed: membership.mailNotices,
      personId: membership.personId,
    })
    .from(membership)
    .where(
      and(
        eq(membership.tenantId, companyId),
        inArray(membership.id, [...ids]),
        isNull(membership.offAt),
      ),
    );
}

/**
 * One event gives one person one line, however often the listener runs. Answers with the lines that are
 * new, so that a mail goes out once too.
 */
export async function addNotices(
  tx: CompanyTx,
  rows: readonly (typeof notice.$inferInsert)[],
): Promise<readonly NoticeRow[]> {
  if (rows.length === 0) return [];
  return tx
    .insert(notice)
    .values([...rows])
    .onConflictDoNothing()
    .returning();
}
