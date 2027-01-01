import { Inject, Injectable } from '@nestjs/common';
import { type Db, designPaper } from '@raylinea/db/studio';
import { ADMIN_DB } from '@raylinea/server/db/admin.token';
import { eq } from 'drizzle-orm';

/**
 * Whose paper an id names: the print page arrives with a paper's id and its signed grant, and no session or
 * company. The company is found here, on the admin path, and every read after it is the company's own.
 */
@Injectable()
export class StudioPaperPrintAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async tenantOf(paperId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ tenantId: designPaper.tenantId })
      .from(designPaper)
      .where(eq(designPaper.id, paperId));
    return row?.tenantId ?? null;
  }
}
