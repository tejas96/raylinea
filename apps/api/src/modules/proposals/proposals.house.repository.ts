import { type DbTransaction, designVersion, designVersionHouse } from '@raylinea/db';
import { type HousePictures, housePicturesOf } from '@raylinea/domain';
import { and, desc, eq, inArray } from 'drizzle-orm';

/* The pictures of a design's house, as a proposal and a design's card read them, on the CALLER's transaction. */

/** The house of one version of a design; `null` where none was pictured. */
export async function houseOfVersion(
  tx: DbTransaction,
  tenantId: string,
  designVersionId: string,
): Promise<HousePictures | null> {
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
  return housePicturesOf(kept);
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
