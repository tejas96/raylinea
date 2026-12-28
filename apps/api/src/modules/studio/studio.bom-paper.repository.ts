import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { type BomPaperContent, bomPaperContentSchema } from '@raylinea/contracts';
import { type DbTransaction, designPaper, type TenantPool } from '@raylinea/db';
import { and, eq } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import { TENANT_DB } from '../../common/db/tenant.token';
import type { PaperOf } from './internal/bom-paper';
import { paperSignsOf } from './internal/design-signs';
import { signsNowIn } from './studio.design-sign-log.repository';
import { type VersionAsk, versionIn } from './studio.design-version.repository';

/** A paper as it was made, of which design, and whether it holds money. */
export interface StoredPaper {
  readonly id: string;
  readonly designId: string;
  readonly withRates: boolean;
  readonly content: BomPaperContent;
}

export interface PaperToKeep {
  readonly designId: string;
  /** The save of the design it was counted from. */
  readonly saved: number;
  /** `null`: the page it comes from sends no count, so the paper is of no version. */
  readonly version: Omit<VersionAsk, 'designId' | 'saved'> | null;
  /** The paper, once it is known which version it is of and who signed that; whether it holds money is read from it. */
  readonly contentOf: (of: PaperOf) => BomPaperContent;
}

type PaperRow = typeof designPaper.$inferInsert;

/** Of all it says, its day, its maker and its signs with it: the same list made again that day is the same paper. */
const hashOf = (content: BomPaperContent): string =>
  createHash('sha256').update(JSON.stringify(content)).digest('hex');

/** The paper's id: the one that is there already, where the same was made before. */
async function keptIn(tx: DbTransaction, paper: PaperRow): Promise<string> {
  const [kept] = await tx
    .insert(designPaper)
    .values(paper)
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
        eq(designPaper.tenantId, paper.tenantId),
        eq(designPaper.designId, paper.designId),
        eq(designPaper.contentHash, paper.contentHash),
      ),
    );
  if (same === undefined) throw new Error('the paper is neither written nor there');
  return same.id;
}

/** The papers of a company's designs, on the runtime pool. A paper is written once and never changed. */
@Injectable()
export class StudioBomPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * Keeps the paper and the version of the design it is of, both or neither; `null`: the design or its site was
   * saved since it was counted, and nothing is kept.
   */
  keep(
    tenantId: string,
    { designId, saved, version, contentOf }: PaperToKeep,
    act: Act,
  ): Promise<Pick<StoredPaper, 'id' | 'content'> | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const of = version && (await versionIn(tx, tenantId, { designId, saved, ...version }, act));
      if (version !== null && of === null) return null;
      const content = contentOf(
        version && of
          ? {
              issue: { job: of.job, version: of.number },
              signs: paperSignsOf((await signsNowIn(tx, tenantId, designId, version.roofs)).signs),
            }
          : {},
      );
      const id = await keptIn(tx, {
        ...{ tenantId, designId, version: saved, designVersionId: of?.id },
        ...{ content, contentHash: hashOf(content), withRates: content.money !== null },
        ...{ createdAt: new Date(act.now), createdBy: act.actorUserId },
      });
      return { id, content };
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
