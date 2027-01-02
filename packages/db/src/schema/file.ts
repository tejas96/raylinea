import type { StorageProvider } from '@raylinea/domain';
import { isNull } from 'drizzle-orm';
import { bigint, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { companyRowColumns } from './company-row';

/** A stored file. Its bytes stand under `<company>/<id>` in the object store named by `provider`. */
export const file = pgTable(
  'file',
  {
    ...companyRowColumns(),
    kind: text('kind').notNull(),
    name: text('name').notNull(),
    contentType: text('content_type').notNull(),
    byteSize: bigint('byte_size', { mode: 'number' }).notNull(),
    checksumSha256: text('checksum_sha256').notNull(),
    provider: text('provider').$type<StorageProvider>().notNull(),
    subjectKind: text('subject_kind'),
    subjectId: uuid('subject_id'),
    /** `null` for one that a job or a customer made. */
    uploadedBy: uuid('uploaded_by'),
    declaredAt: timestamp('declared_at', { withTimezone: true, mode: 'date' }).notNull(),
    /** Set once the store holds the declared bytes; until then nobody can open it. */
    uploadedAt: timestamp('uploaded_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    index('file_tenant_subject_idx').on(table.tenantId, table.subjectKind, table.subjectId),
    index('file_unfinished_idx').on(table.declaredAt).where(isNull(table.uploadedAt)),
  ],
);
