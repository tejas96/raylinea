import { Inject, Injectable, Logger } from '@nestjs/common';
import { type DesignSizeWire, studioPanelsSchema } from '@raylinea/contracts';
import {
  type DbTransaction,
  designDocument,
  designVersion,
  designVersionHouse,
  type TenantPool,
} from '@raylinea/db';
import { HOUSE_PICTURES, type HousePictures } from '@raylinea/domain';
import { designSizeOf } from '@raylinea/domain/studio-kernel';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import { TENANT_DB } from '../../common/db/tenant.token';
import { type LeadReader, lockLeadInScope } from '../crm/crm.public';
import { houseOfVersion, newestHouses } from '../proposals/proposals.public';
import { leadIdOfDesign } from './studio.design-read.repository';

const log = new Logger('StudioDesignHouse');

/** What the cards of some designs say of them, each by its design. */
export interface DesignLooks {
  /** `null`: it has no panels, or was never opened. One whose panels this api cannot read is left out. */
  readonly sizes: ReadonlyMap<string, DesignSizeWire | null>;
  /** The stored picture of its whole house. */
  readonly houses: Awaited<ReturnType<typeof newestHouses>>;
}

/** The pictures of a design's house, and how big a design is: what a card and a document show of it. */
@Injectable()
export class StudioDesignHouseRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * Gives a version its pictures. One that has them keeps its own (`already`): a proposal may name them. The lead's
   * lock makes two devices at once one after the other, so a version never holds a part of each.
   */
  keep(
    reader: LeadReader,
    on: { readonly designId: string; readonly versionId: string },
    { files, googleMap }: HousePictures,
    act: Act,
  ): Promise<'kept' | 'already' | 'not-found'> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const leadId = await leadIdOfDesign(tx, tenantId, on.designId);
      if (leadId === null || (await lockLeadInScope(tx, reader, leadId)) === null) {
        return 'not-found';
      }
      const [version] = await tx
        .select({ id: designVersion.id })
        .from(designVersion)
        .where(
          and(
            eq(designVersion.tenantId, tenantId),
            eq(designVersion.designId, on.designId),
            eq(designVersion.id, on.versionId),
          ),
        );
      if (version === undefined) return 'not-found';
      if ((await houseOfVersion(tx, tenantId, version.id)) !== null) return 'already';
      await tx.insert(designVersionHouse).values(
        HOUSE_PICTURES.map((picture) => ({
          ...{ tenantId, designVersionId: version.id, picture, fileId: files[picture] },
          ...{ googleMap, createdAt: new Date(act.now), createdBy: act.actorUserId },
        })),
      );
      return 'kept';
    });
  }

  looksOf(tenantId: string, designIds: readonly string[]): Promise<DesignLooks> {
    return this.db.withTenantTransaction(tenantId, async (tx) => ({
      sizes: await sizesOf(tx, tenantId, designIds),
      houses: await newestHouses(tx, tenantId, designIds),
    }));
  }

  sizes(tenantId: string, designIds: readonly string[]): Promise<DesignLooks['sizes']> {
    return this.db.withTenantTransaction(tenantId, (tx) => sizesOf(tx, tenantId, designIds));
  }
}

/** The size of each design as it is saved now: its panels alone are read, never the whole drawing. */
async function sizesOf(
  tx: DbTransaction,
  tenantId: string,
  designIds: readonly string[],
): Promise<DesignLooks['sizes']> {
  if (designIds.length === 0) return new Map();
  const rows = await tx
    .select({
      designId: designDocument.designId,
      panels: sql<unknown>`${designDocument.body} -> 'panels'`,
    })
    .from(designDocument)
    .where(
      and(eq(designDocument.tenantId, tenantId), inArray(designDocument.designId, [...designIds])),
    );
  const sizes = new Map<string, DesignSizeWire | null>(designIds.map((id) => [id, null]));
  for (const { designId, panels } of rows) {
    if (panels == null) continue;
    const read = studioPanelsSchema.safeParse(panels);
    if (read.success) sizes.set(designId, designSizeOf(read.data));
    else {
      sizes.delete(designId);
      log.warn(`The panels of design ${designId} cannot be read: its size is not said.`);
    }
  }
  return sizes;
}
