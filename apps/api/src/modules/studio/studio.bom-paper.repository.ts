import { Inject, Injectable } from '@nestjs/common';
import { type BomPaperContent, bomPaperContentSchema } from '@raylinea/contracts';
import { designPaper, type TenantPool } from '@raylinea/db';
import { and, eq } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import { TENANT_DB } from '../../common/db/tenant.token';

/** A paper as it was made, of which design, and whether it holds money. */
export interface StoredPaper {
  readonly id: string;
  readonly designId: string;
  readonly withRates: boolean;
  readonly content: BomPaperContent;
}

/** Whether it holds money is read from its content, so the two never differ. */
export interface PaperMade extends Omit<StoredPaper, 'id' | 'withRates'> {
  /** The save of the design it was counted from. */
  readonly version: number;
  readonly contentHash: string;
}

/** The papers of a company's designs, on the runtime pool. A paper is written once and never changed. */
@Injectable()
export class StudioBomPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** Keeps the paper, and answers its id: the one that is there already, where the same was made before. */
  keep(tenantId: string, { contentHash, ...made }: PaperMade, act: Act): Promise<string> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [kept] = await tx
        .insert(designPaper)
        .values({
          ...{ tenantId, contentHash, ...made, withRates: made.content.money !== null },
          ...{ createdAt: new Date(act.now), createdBy: act.actorUserId },
        })
        .onConflictDoNothing({
          target: [designPaper.tenantId, designPaper.designId, designPaper.contentHash],
        })
        .returning({ id: designPaper.id });
      if (kept !== undefined) return kept.id;
      const [same] = await tx
        .select({ id: designPaper.id })
        .from(designPaper)
        .where(
          and(
            eq(designPaper.tenantId, tenantId),
            eq(designPaper.designId, made.designId),
            eq(designPaper.contentHash, contentHash),
          ),
        );
      if (same === undefined) throw new Error('the paper is neither written nor there');
      return same.id;
    });
  }

  find(tenantId: string, paperId: string): Promise<StoredPaper | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select({
          id: designPaper.id,
          designId: designPaper.designId,
          withRates: designPaper.withRates,
          content: designPaper.content,
        })
        .from(designPaper)
        .where(and(eq(designPaper.tenantId, tenantId), eq(designPaper.id, paperId)));
      return row === undefined
        ? null
        : { ...row, content: bomPaperContentSchema.parse(row.content) };
    });
  }
}
