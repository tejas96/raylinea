import { Inject, Injectable, Logger } from '@nestjs/common';
import { type DesignSizeWire, studioPanelsSchema } from '@raylinea/contracts';
import {
  type DbTransaction,
  designDocument,
  designVersion,
  designVersionHouse,
  designVersionSun,
  type TenantPool,
} from '@raylinea/db';
import type {
  House3d,
  HousePictureKind,
  HousePictures,
  PicturedHouse,
  PrintedSun,
} from '@raylinea/domain';
import { designSizeOf } from '@raylinea/domain/studio-kernel';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import { TENANT_DB } from '../../common/db/tenant.token';
import { type LeadReader, lockLeadInScope } from '../crm/crm.public';
import { housePicturedOf, newestHouses } from '../proposals/proposals.public';
import { leadIdOfDesign } from './studio.design-read.repository';

const log = new Logger('StudioDesignHouse');

export interface DesignVersionAt {
  readonly designId: string;
  readonly versionId: string;
}
/** `kept: false`: the version has its own, and keeps it. `null`: there is no such version for this reader. */
export type KeptOutcome = { readonly kept: boolean } | null;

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
   * Gives a version its pictures. One that has them keeps its own: a proposal may name them. The lead's
   * lock makes two devices at once one after the other, so a version never holds a part of each.
   */
  keep(
    reader: LeadReader,
    on: DesignVersionAt,
    house: HousePictures,
    act: Act,
  ): Promise<KeptOutcome> {
    return this.give(reader, on, 'house', (tx) => picturesGiven(tx, reader, on, house, act));
  }

  /** The same for the sun on its panels: the numbers and the pictures of them, together. */
  keepSun(
    reader: LeadReader,
    on: DesignVersionAt,
    sun: PrintedSun,
    act: Act,
  ): Promise<KeptOutcome> {
    return this.give(reader, on, 'sun', async (tx) => {
      await picturesGiven(tx, reader, on, sun, act);
      await tx.insert(designVersionSun).values({
        ...{ tenantId: reader.tenantId, designVersionId: on.versionId, facts: sun.facts },
        ...{ createdAt: new Date(act.now), createdBy: act.actorUserId },
      });
    });
  }

  /** The same for its 3D: the model and the ground under it. */
  keep3d(reader: LeadReader, on: DesignVersionAt, house: House3d, act: Act): Promise<KeptOutcome> {
    return this.give(reader, on, 'house3d', (tx) => picturesGiven(tx, reader, on, house, act));
  }

  private give(
    reader: LeadReader,
    on: DesignVersionAt,
    part: keyof PicturedHouse,
    write: (tx: DbTransaction) => Promise<void>,
  ): Promise<KeptOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if (!(await versionInReach(tx, reader, on))) return null;
      const has = await housePicturedOf(tx, tenantId, on.versionId);
      if (has[part] !== null) return { kept: false };
      await write(tx);
      return { kept: true };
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

/** The design has this version, and its lead is in the reader's reach: the lead is locked from here on. */
export async function versionInReach(
  tx: DbTransaction,
  reader: LeadReader,
  { designId, versionId }: DesignVersionAt,
): Promise<boolean> {
  const { tenantId } = reader;
  const leadId = await leadIdOfDesign(tx, tenantId, designId);
  if (leadId === null || (await lockLeadInScope(tx, reader, leadId)) === null) return false;
  const [version] = await tx
    .select({ id: designVersion.id })
    .from(designVersion)
    .where(
      and(
        eq(designVersion.tenantId, tenantId),
        eq(designVersion.designId, designId),
        eq(designVersion.id, versionId),
      ),
    );
  return version !== undefined;
}

/** Each picture of a set, as a row of the version it is of. */
async function picturesGiven(
  tx: DbTransaction,
  { tenantId }: LeadReader,
  { versionId: designVersionId }: DesignVersionAt,
  { files, googleMap }: HousePictures | PrintedSun | House3d,
  act: Act,
): Promise<void> {
  const each = Object.entries<string>(files) as [HousePictureKind, string][];
  await tx.insert(designVersionHouse).values(
    each.map(([picture, fileId]) => ({
      ...{ tenantId, designVersionId, picture, fileId, googleMap },
      ...{ createdAt: new Date(act.now), createdBy: act.actorUserId },
    })),
  );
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
