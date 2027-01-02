import { note } from '@raylinea/db';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { type CreationKey, type Keyed, replayOf } from '../../common/creation-key';
import type { CompanyTx } from '../../common/db/company-db';
import { lockCreationKey } from '../../common/db/creation-key-lock';
import { foundOne } from '../../common/db/found-one';

export type NoteRow = typeof note.$inferSelect;

/** With a key, a second send finds what the first made. */
export async function addNote(
  tx: CompanyTx,
  values: typeof note.$inferInsert,
  key: CreationKey | null,
): Promise<Keyed<NoteRow>> {
  if (key !== null) {
    await lockCreationKey(tx, key);
    const [before] = await tx
      .select()
      .from(note)
      .where(and(eq(note.tenantId, values.tenantId), eq(note.creationKey, key.key)));
    if (before !== undefined) return replayOf(before, before.creationFingerprint, key);
  }
  const rows = await tx
    .insert(note)
    .values({ ...values, creationKey: key?.key, creationFingerprint: key?.fingerprint })
    .returning();
  return { outcome: 'created', row: foundOne(rows) };
}

/** One's own note, held, or the shared 404. */
export async function lockOwnNote(
  tx: CompanyTx,
  companyId: string,
  id: string,
  memberId: string,
): Promise<NoteRow> {
  const rows = await tx
    .select()
    .from(note)
    .where(
      and(
        eq(note.tenantId, companyId),
        eq(note.id, id),
        eq(note.writtenBy, memberId),
        isNull(note.archivedAt),
      ),
    )
    .for('update');
  return foundOne(rows);
}

export async function changeNote(
  tx: CompanyTx,
  { tenantId, id }: NoteRow,
  values: Partial<NoteRow>,
): Promise<NoteRow> {
  const rows = await tx
    .update(note)
    .set(values)
    .where(and(eq(note.tenantId, tenantId), eq(note.id, id)))
    .returning();
  return foundOne(rows);
}

/** Every note about one lead becomes one about another. */
export async function rehangNotes(
  tx: CompanyTx,
  companyId: string,
  fromId: string,
  to: { readonly leadId: string; readonly customerId: string },
): Promise<void> {
  const { leadId, customerId } = to;
  await tx
    .update(note)
    .set({
      leadId,
      customerId,
      subjectId: sql`case when ${note.subjectKind} = 'lead' then ${leadId}::uuid else ${note.subjectId} end`,
    })
    .where(and(eq(note.tenantId, companyId), eq(note.leadId, fromId)));
}

const ofCustomer = (companyId: string, customerId: string) =>
  and(eq(note.tenantId, companyId), eq(note.customerId, customerId));

export async function countNotesOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<number> {
  return tx.$count(note, ofCustomer(companyId, customerId));
}

export async function notesOf(tx: CompanyTx, companyId: string, customerId: string) {
  return tx
    .select({ text: note.text, writtenAt: note.createdAt })
    .from(note)
    .where(ofCustomer(companyId, customerId))
    .orderBy(asc(note.createdAt));
}

export async function dropNotesOf(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<void> {
  await tx.delete(note).where(ofCustomer(companyId, customerId));
}
