import {
  type DbTransaction,
  designVersion,
  designVersionHouse,
  designVersionSun,
} from '@raylinea/db/studio';
import { type HouseWanted, type PicturedHouse, picturedHouseOf } from '@raylinea/domain';
import { and, desc, eq, inArray } from 'drizzle-orm';

/* The pictures of a design's house, as a proposal, a design's card and its energy report read them, on the CALLER's transaction. */

/** What one version of a design keeps of its house: its pictures, the sun on its panels, and its 3D. */
export async function housePicturedOf(
  tx: DbTransaction,
  tenantId: string,
  designVersionId: string,
): Promise<PicturedHouse> {
  const { picture, fileId, googleMap } = designVersionHouse;
  const kept = await tx
    .select({ picture, fileId, googleMap })
    .from(designVersionHouse)
    .where(
      and(
        eq(designVersionHouse.tenantId, tenantId),
        eq(designVersionHouse.designVersionId, designVersionId),
      ),
    );
  const [sun] = await tx
    .select({ facts: designVersionSun.facts })
    .from(designVersionSun)
    .where(
      and(
        eq(designVersionSun.tenantId, tenantId),
        eq(designVersionSun.designVersionId, designVersionId),
      ),
    );
  return picturedHouseOf(kept, sun?.facts ?? null);
}

export async function houseWantedOf(
  tx: DbTransaction,
  tenantId: string,
  designVersionId: string,
): Promise<HouseWanted> {
  const { house, sun, house3d } = await housePicturedOf(tx, tenantId, designVersionId);
  return {
    houseWantedFor: house === null ? designVersionId : null,
    sunWantedFor: sun === null ? designVersionId : null,
    house3dWantedFor: house3d === null ? designVersionId : null,
  };
}

/** Each design's whole house, from the newest version that has one, by the design. */
export async function newestHouses(
  tx: DbTransaction,
  tenantId: string,
  designIds: readonly string[],
): Promise<ReadonlyMap<string, { readonly fileId: string; readonly googleMap: boolean }>> {
  if (designIds.length === 0) return new Map();
  const newest = await tx
    .selectDistinctOn([designVersion.designId], {
      designId: designVersion.designId,
      fileId: designVersionHouse.fileId,
      googleMap: designVersionHouse.googleMap,
    })
    .from(designVersionHouse)
    .innerJoin(
      designVersion,
      and(
        eq(designVersion.id, designVersionHouse.designVersionId),
        eq(designVersion.tenantId, designVersionHouse.tenantId),
      ),
    )
    .where(
      and(
        eq(designVersionHouse.tenantId, tenantId),
        eq(designVersionHouse.picture, 'whole'),
        inArray(designVersion.designId, [...designIds]),
      ),
    )
    .orderBy(designVersion.designId, desc(designVersion.number));
  return new Map(newest.map(({ designId, ...house }) => [designId, house]));
}
