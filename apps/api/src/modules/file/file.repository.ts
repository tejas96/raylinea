import { file } from '@raylinea/db';
import type { FileKind, SubjectKind } from '@raylinea/domain';
import { and, desc, eq, inArray, isNotNull } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { refuse } from '../../common/errors/refuse';

export type FileRow = typeof file.$inferSelect;

export async function addFile(
  tx: CompanyTx,
  row: typeof file.$inferInsert,
): Promise<FileRow | null> {
  const [added] = await tx.insert(file).values(row).onConflictDoNothing().returning();
  return added ?? null;
}

export async function readFiles(
  tx: CompanyTx,
  companyId: string,
  ids: readonly string[],
): Promise<FileRow[]> {
  return tx
    .select()
    .from(file)
    .where(and(eq(file.tenantId, companyId), inArray(file.id, [...ids])));
}

/** What hangs on one record, the newest first. */
export async function readFilesOf(
  tx: CompanyTx,
  companyId: string,
  subject: { readonly kind: SubjectKind; readonly id: string },
): Promise<FileRow[]> {
  return tx
    .select()
    .from(file)
    .where(
      and(
        eq(file.tenantId, companyId),
        eq(file.subjectKind, subject.kind),
        eq(file.subjectId, subject.id),
        isNotNull(file.uploadedAt),
      ),
    )
    .orderBy(desc(file.declaredAt), desc(file.id));
}

export async function markUploaded(tx: CompanyTx, companyId: string, id: string): Promise<void> {
  await tx
    .update(file)
    .set({ uploadedAt: new Date() })
    .where(and(eq(file.tenantId, companyId), eq(file.id, id)));
}

export async function deleteFile(tx: CompanyTx, companyId: string, id: string): Promise<void> {
  await tx.delete(file).where(and(eq(file.tenantId, companyId), eq(file.id, id)));
}

/**
 * Hangs an uploaded file on a record, and refuses one that is not there, is of another kind, came from
 * somebody else or hangs on another record already. Whoever may see the record may open the file from then on.
 */
export async function hangFile(
  tx: CompanyTx,
  companyId: string,
  use: {
    readonly fileId: string;
    readonly kind: FileKind;
    readonly subject: { readonly kind: SubjectKind; readonly id: string };
    /** The member who hangs it, and who must have sent it; `null` for a customer on a page of their own. */
    readonly by: string | null;
  },
): Promise<FileRow> {
  const { fileId, kind, subject, by } = use;
  const [row] = await tx
    .select()
    .from(file)
    .where(
      and(
        eq(file.tenantId, companyId),
        eq(file.id, fileId),
        eq(file.kind, kind),
        isNotNull(file.uploadedAt),
      ),
    )
    .for('update');
  const isFree =
    row !== undefined &&
    ((row.subjectId === null && row.uploadedBy === by) ||
      (row.subjectId === subject.id && row.subjectKind === subject.kind));
  if (!isFree) return refuse('FILE_UNUSABLE', 'This file cannot be used here.');
  await tx
    .update(file)
    .set({ subjectKind: subject.kind, subjectId: subject.id })
    .where(and(eq(file.tenantId, companyId), eq(file.id, fileId)));
  return row;
}
