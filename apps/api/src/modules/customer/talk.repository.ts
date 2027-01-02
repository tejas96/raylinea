import { talk } from '@raylinea/db';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { type CreationKey, type Keyed, replayOf } from '../../common/creation-key';
import type { CompanyTx } from '../../common/db/company-db';
import { lockCreationKey } from '../../common/db/creation-key-lock';
import { foundOne } from '../../common/db/found-one';

export type TalkRow = typeof talk.$inferSelect;

/** With a key, a second send finds what the first made. */
export async function insertTalk(
  tx: CompanyTx,
  values: typeof talk.$inferInsert,
): Promise<TalkRow> {
  return foundOne(await tx.insert(talk).values(values).returning());
}

/** One that a person sent: twice sent, it is written once. */
export async function addTalk(
  tx: CompanyTx,
  values: typeof talk.$inferInsert,
  key: CreationKey | null,
): Promise<Keyed<TalkRow>> {
  if (key !== null) {
    await lockCreationKey(tx, key);
    const [before] = await tx
      .select()
      .from(talk)
      .where(and(eq(talk.tenantId, values.tenantId), eq(talk.creationKey, key.key)));
    if (before !== undefined) return replayOf(before, before.creationFingerprint, key);
  }
  const row = await insertTalk(tx, {
    ...values,
    creationKey: key?.key,
    creationFingerprint: key?.fingerprint,
  });
  return { outcome: 'created', row };
}

/** What somebody wrote down themselves, held. */
export async function lockTalk(tx: CompanyTx, companyId: string, id: string): Promise<TalkRow> {
  const rows = await tx
    .select()
    .from(talk)
    .where(and(eq(talk.tenantId, companyId), eq(talk.id, id), isNull(talk.archivedAt)))
    .for('update');
  return foundOne(rows);
}

export async function dropTalk(tx: CompanyTx, { tenantId, id }: TalkRow): Promise<void> {
  await tx
    .update(talk)
    .set({ archivedAt: new Date() })
    .where(and(eq(talk.tenantId, tenantId), eq(talk.id, id)));
}

/** What is left of the talks of a lead, the newest first. */
export async function talksOf(
  tx: CompanyTx,
  companyId: string,
  leadId: string,
): Promise<TalkRow[]> {
  return tx
    .select()
    .from(talk)
    .where(and(eq(talk.tenantId, companyId), eq(talk.leadId, leadId), isNull(talk.archivedAt)))
    .orderBy(talk.at);
}

/** Every talk about one lead becomes one about another. */
export async function rehangTalks(
  tx: CompanyTx,
  companyId: string,
  fromId: string,
  to: { readonly leadId: string; readonly customerId: string },
): Promise<void> {
  await tx
    .update(talk)
    .set(to)
    .where(and(eq(talk.tenantId, companyId), eq(talk.leadId, fromId)));
}

/** The visit that somebody ticked off last, when they take the tick back. */
export async function lastVisitBy(
  tx: CompanyTx,
  { id, tenantId }: { readonly id: string; readonly tenantId: string },
  memberId: string | null,
): Promise<TalkRow | null> {
  const [row] = await tx
    .select()
    .from(talk)
    .where(
      and(
        eq(talk.tenantId, tenantId),
        eq(talk.leadId, id),
        eq(talk.kind, 'visit'),
        isNull(talk.archivedAt),
        memberId === null ? isNull(talk.doneBy) : eq(talk.doneBy, memberId),
      ),
    )
    .orderBy(desc(talk.at))
    .limit(1);
  return row ?? null;
}
