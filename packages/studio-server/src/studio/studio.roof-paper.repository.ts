import { Inject, Injectable } from '@nestjs/common';
import { type RoofPaperContent, roofPaperContentSchema } from '@raylinea/contracts';
import { type DbTransaction, designPaper, type TenantPool } from '@raylinea/db/studio';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import type { VersionAsk } from './studio.design-version.repository';
import { documentRowOf } from './studio.document.repository';
import { type VersionToSign, versionDrawnIn } from './studio.drawings-paper.repository';
import { paperKeptIn, type StoredPaper } from './studio.paper.repository';

export type RoofPaperKept = Pick<StoredPaper<'roof'>, 'id' | 'content'>;

const kindOf = sql<string>`${designPaper.content} ->> 'kind'`;
const roofOf = sql<string>`${designPaper.content} ->> 'roof'`;

const keptOf = ({ id, content }: Pick<typeof designPaper.$inferSelect, 'id' | 'content'>) => ({
  id,
  content: roofPaperContentSchema.parse(content),
});

const ofDesign = (tenantId: string, designId: string) =>
  and(eq(designPaper.tenantId, tenantId), eq(designPaper.designId, designId), eq(kindOf, 'roof'));

/** What the engineer says of a building, and what stood on it then. */
const saidOf = ({ roof, mark, words, signer, signedFileId }: RoofPaperContent) => ({
  ...{ roof, mark, words, signer, signedFileId },
});

/**
 * The newest says what this one would, whoever made it and on whichever day. One that was signed on paper stands as it
 * was signed, as long as the same stands on the roof.
 */
function isSaidIn(newest: RoofPaperContent, content: RoofPaperContent): boolean {
  const all = ({ day: _day, madeBy: _by, replaces: _was, ...says }: RoofPaperContent) => says;
  const part = newest.signedFileId === null ? all : saidOf;
  // Both read by the one shape: the store keeps no order of the fields.
  const written = (one: RoofPaperContent) =>
    JSON.stringify(part(roofPaperContentSchema.parse(one)));
  return written(newest) === written(content);
}

/** The newest certificate of the building that has one of these roofs. */
async function newestIn(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
  roofIds: readonly string[],
): Promise<RoofPaperKept | null> {
  const { id, content, createdAt } = designPaper;
  const [row] = await tx
    .select({ id, content })
    .from(designPaper)
    .where(and(ofDesign(tenantId, designId), inArray(roofOf, [...roofIds])))
    .orderBy(desc(createdAt), desc(id))
    .limit(1);
  return row === undefined ? null : keptOf(row);
}

/** The roof certificates of a company's designs, on the runtime pool. */
@Injectable()
export class StudioRoofPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** The design's version as it stands; `null`: the design or its site was saved since the person looked. */
  versionOf(tenantId: string, ask: VersionAsk, act: Act): Promise<VersionToSign | null> {
    return this.db.withTenantTransaction(tenantId, (tx) => versionDrawnIn(tx, tenantId, ask, act));
  }

  /**
   * Keeps a certificate in the place of the one that the person saw, or gives the newest where that says the same;
   * `null`: the building has a newer one that says something else.
   */
  keep(
    tenantId: string,
    {
      roofIds,
      content,
      ...of
    }: {
      readonly designId: string;
      readonly saved: number;
      readonly versionId: string;
      /** All the roofs of its building. */
      readonly roofIds: readonly string[];
      readonly content: RoofPaperContent;
    },
    act: Act,
  ): Promise<RoofPaperKept | null> {
    const { designId } = of;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      // Two certificates of one design wait for each other: the newest is read under the lock.
      await documentRowOf(tx, tenantId, designId, true);
      const newest = await newestIn(tx, tenantId, designId, roofIds);
      if (newest !== null && isSaidIn(newest.content, content)) return newest;
      if ((newest?.id ?? null) !== content.replaces) return null;
      return paperKeptIn(tx, { tenantId, ...of, content, withRates: false }, act);
    });
  }

  /** The newest certificate of each roof that one was made for, the newest first. */
  async list(tenantId: string, designId: string): Promise<readonly RoofPaperKept[]> {
    const { id, content, createdAt } = designPaper;
    const rows = await this.db.withTenantTransaction(tenantId, (tx) => {
      const newest = tx
        .selectDistinctOn([roofOf], { id, content, createdAt })
        .from(designPaper)
        .where(ofDesign(tenantId, designId))
        .orderBy(roofOf, desc(createdAt), desc(id))
        .as('newest');
      return tx.select().from(newest).orderBy(desc(newest.createdAt), desc(newest.id));
    });
    return rows.map(keptOf);
  }
}
