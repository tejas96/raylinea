import { Inject, Injectable } from '@nestjs/common';
import type { KeepViews } from '@raylinea/contracts';
import {
  type DbTransaction,
  designVersionDrawings,
  designVersionView,
  type TenantPool,
} from '@raylinea/db/studio';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq, inArray } from 'drizzle-orm';
import {
  type DesignVersionAt,
  type KeptOutcome,
  versionInReach,
} from './studio.design-house.repository';

/** The pictures of the 3D of a version of a design, which its drawings show. */
@Injectable()
export class StudioDesignViewsRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** Gives a version the pictures it has none of: the first one of a name stays, for a paper may show it. */
  keep(
    reader: Reader,
    on: DesignVersionAt,
    views: KeepViews['views'],
    act: Act,
  ): Promise<KeptOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if (!(await versionInReach(tx, reader, on))) return null;
      const table = designVersionView;
      const given = await tx
        .insert(table)
        .values(
          views.map(({ view, fileId }) => ({
            ...{ tenantId, designVersionId: on.versionId, view, fileId },
            ...{ createdAt: new Date(act.now), createdBy: act.actorUserId },
          })),
        )
        .onConflictDoNothing({ target: [table.tenantId, table.designVersionId, table.view] })
        .returning({ id: table.id });
      return { kept: given.length > 0 };
    });
  }

  /** The stored file of each picture that those kept sheets name, by its name. */
  async filesOf(
    tenantId: string,
    sheetsId: string,
    named: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    const [sheets, views] = [designVersionDrawings, designVersionView];
    const rows = await this.db.withTenantTransaction(tenantId, (tx) =>
      tx
        .select({ view: views.view, fileId: views.fileId })
        .from(views)
        .innerJoin(sheets, eq(sheets.designVersionId, views.designVersionId))
        .where(
          and(
            eq(views.tenantId, tenantId),
            eq(sheets.tenantId, tenantId),
            eq(sheets.id, sheetsId),
            inArray(views.view, [...named]),
          ),
        ),
    );
    return new Map(rows.map(({ view, fileId }) => [view, fileId]));
  }
}

/** The names of the pictures that a version has. */
export async function viewsKeptIn(
  tx: DbTransaction,
  tenantId: string,
  versionId: string,
): Promise<ReadonlySet<string>> {
  const table = designVersionView;
  const rows = await tx
    .select({ view: table.view })
    .from(table)
    .where(and(eq(table.tenantId, tenantId), eq(table.designVersionId, versionId)));
  return new Set(rows.map(({ view }) => view));
}
