import { Inject, Injectable } from '@nestjs/common';
import { type Db, file } from '@raylinea/db';
import type { FileKind } from '@raylinea/domain';
import { and, eq, isNull, lt } from 'drizzle-orm';
import { ADMIN_DB } from '../../common/db/admin.token';

const AT_ONCE = 500;

/** Files that were declared and never came, and those whose time is over, of every company. */
@Injectable()
export class FileAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  unfinished(before: Date) {
    return this.db
      .select({ id: file.id, companyId: file.tenantId })
      .from(file)
      .where(and(isNull(file.uploadedAt), lt(file.declaredAt, before)))
      .limit(AT_ONCE);
  }

  /** Uploaded files of one kind that are older than it lives. */
  tooOld(kind: FileKind, before: Date) {
    return this.db
      .select({ id: file.id, companyId: file.tenantId })
      .from(file)
      .where(and(eq(file.kind, kind), lt(file.uploadedAt, before)))
      .limit(AT_ONCE);
  }

  async drop(id: string): Promise<void> {
    await this.db.delete(file).where(eq(file.id, id));
  }

  async forget(id: string): Promise<void> {
    await this.db.delete(file).where(and(eq(file.id, id), isNull(file.uploadedAt)));
  }
}
