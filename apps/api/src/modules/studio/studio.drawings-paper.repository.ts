import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  type DrawingsPaperContent,
  drawingPageSchema,
  type PaperSigns,
  studioDocumentSchema,
} from '@raylinea/contracts';
import { type DbTransaction, designVersionDrawings, type TenantPool } from '@raylinea/db';
import type { DrawingPage, StudioDocument } from '@raylinea/domain';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Act } from '../../common/auth/session-context';
import { TENANT_DB } from '../../common/db/tenant.token';
import { paperSignsOf } from './internal/design-signs';
import { signsNowIn } from './studio.design-sign-log.repository';
import { type FrozenVersion, type VersionAsk, versionIn } from './studio.design-version.repository';
import { documentRowOf } from './studio.document.repository';
import { paperKeptIn, type StoredPaper } from './studio.paper.repository';

const pagesSchema = z.array(drawingPageSchema);

/** The version that a paper of drawings is of, and who signed that moment. */
export interface VersionToDraw extends FrozenVersion {
  /**
   * The design as it is saved, not as its version has it: a version stays the same where a person only said that a
   * height is right, and the sheets say whether one did.
   */
  readonly document: StudioDocument;
  readonly signs: PaperSigns;
}

/** Its number in the set, and which sheet of its drawing it is. */
export type SheetName = Pick<DrawingPage, 'code' | 'part'>;

export interface DrawingsToKeep {
  readonly designId: string;
  readonly saved: number;
  readonly versionId: string;
  readonly pages: readonly DrawingPage[];
  /** The paper, once its sheets have an id. */
  readonly contentOf: (sheetsId: string) => DrawingsPaperContent;
}

/** The drawings of a version of a design, and the papers that show them, on the runtime pool. */
@Injectable()
export class StudioDrawingsPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * The design's version as it stands, kept before anything is drawn: a large design takes a while to draw, and no row
   * is locked meanwhile. `null`: the design or its site was saved since it was counted, and nothing is kept.
   */
  versionToDraw(tenantId: string, ask: VersionAsk, act: Act): Promise<VersionToDraw | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const of = await versionIn(tx, tenantId, ask, act);
      if (of === null) return null;
      // Its row is locked since the version was made: this is the save that was counted.
      const saved = await documentRowOf(tx, tenantId, ask.designId, false);
      if (saved === null) throw new Error('the design of the drawings is not there');
      const { signs } = await signsNowIn(tx, tenantId, ask.designId, ask.roofs);
      return {
        ...of,
        document: studioDocumentSchema.parse(saved.body),
        signs: paperSignsOf(signs),
      };
    });
  }

  /** Keeps the sheets with their version, and the paper that shows them. */
  keep(
    tenantId: string,
    { designId, saved, versionId, pages, contentOf }: DrawingsToKeep,
    act: Act,
  ): Promise<Pick<StoredPaper<'drawings'>, 'id' | 'content'>> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const content = contentOf(await sheetsKeptIn(tx, { tenantId, versionId, pages }, act));
      const paper = { tenantId, designId, saved, versionId, content, withRates: false };
      return paperKeptIn(tx, paper, act);
    });
  }

  /** The sheets that a paper names. */
  async pagesOf(tenantId: string, sheetsId: string): Promise<readonly DrawingPage[]> {
    const [row] = await this.db.withTenantTransaction(tenantId, (tx) =>
      tx
        .select({ sheets: designVersionDrawings.sheets })
        .from(designVersionDrawings)
        .where(
          and(eq(designVersionDrawings.tenantId, tenantId), eq(designVersionDrawings.id, sheetsId)),
        ),
    );
    if (row === undefined) throw new Error('the sheets of a paper are not there');
    return pagesSchema.parse(row.sheets);
  }

  /** What the sheet at this place of the set, from 1, is called; `null`: the set has none there. */
  async sheetNameOf(tenantId: string, sheetsId: string, sheet: number): Promise<SheetName | null> {
    const { sheets, tenantId: owner, id } = designVersionDrawings;
    const at = sql`${sheets} -> ${sheet - 1}::int`;
    const [row] = await this.db.withTenantTransaction(tenantId, (tx) =>
      tx
        .select({
          code: sql<string | null>`${at} ->> 'code'`,
          part: sql<string | null>`${at} ->> 'part'`,
        })
        .from(designVersionDrawings)
        .where(and(eq(owner, tenantId), eq(id, sheetsId))),
    );
    if (row === undefined) throw new Error('the sheets of a paper are not there');
    return row.code === null ? null : { code: row.code, part: row.part };
  }
}

/** The sheets as they are kept: those that are there already, where the version was drawn the same before. */
async function sheetsKeptIn(
  tx: DbTransaction,
  {
    tenantId,
    versionId: designVersionId,
    pages,
  }: Pick<DrawingsToKeep, 'versionId' | 'pages'> & {
    readonly tenantId: string;
  },
  act: Act,
): Promise<string> {
  const table = designVersionDrawings;
  const contentHash = createHash('sha256').update(JSON.stringify(pages)).digest('hex');
  const [kept] = await tx
    .insert(table)
    .values({
      ...{ tenantId, designVersionId, sheets: pages, contentHash },
      ...{ createdAt: new Date(act.now), createdBy: act.actorUserId },
    })
    .onConflictDoNothing({ target: [table.tenantId, table.designVersionId, table.contentHash] })
    .returning({ id: table.id });
  if (kept !== undefined) return kept.id;
  const [same] = await tx
    .select({ id: table.id })
    .from(table)
    .where(
      and(
        eq(table.tenantId, tenantId),
        eq(table.designVersionId, designVersionId),
        eq(table.contentHash, contentHash),
      ),
    );
  if (same === undefined) throw new Error('the sheets are neither written nor there');
  return same.id;
}
