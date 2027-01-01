import { Inject, Injectable } from '@nestjs/common';
import type { PlaneAnswer } from '@raylinea/contracts';
import { type Db, energyPlaneYield } from '@raylinea/db/studio';
import type { Coordinate } from '@raylinea/domain';
import { REFERENCE_DB } from '@raylinea/server/db/reference.token';
import { and, desc, eq } from 'drizzle-orm';

/** What the energy source answered for one plane of a point: a year of 1 kWp at zero loss. */
export interface KeptPlane extends PlaneAnswer {
  /** The point's best plane: facing the equator, at the tilt the source picked. */
  readonly best: boolean;
}

type PlaneRow = typeof energyPlaneYield.$inferSelect;

/** How the source came to it; `null` in a row of before it was kept, and where the source did not say. */
function partsOf({ sunKwhM2, anglePercent, spreadKwh, yearFrom, yearTo }: PlaneRow) {
  if (sunKwhM2 === null || anglePercent === null) return null;
  const years = yearFrom === null || yearTo === null ? null : { from: yearFrom, to: yearTo };
  return { sunKwhM2, anglePercent, spreadKwh, years };
}

/**
 * The planes of a point, read back. No tenant predicate, and that is correct: a point
 * on the map belongs to no company and holds nothing of one.
 */
@Injectable()
export class PlaneYieldReferenceRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(REFERENCE_DB) private readonly db: Db) {}

  async at(point: Coordinate): Promise<readonly KeptPlane[]> {
    const rows = await this.db
      .select()
      .from(energyPlaneYield)
      .where(
        and(
          eq(energyPlaneYield.latitude, point.latitude),
          eq(energyPlaneYield.longitude, point.longitude),
        ),
      )
      .orderBy(desc(energyPlaneYield.askedAt));
    return rows.map((row) => ({
      ...{ database: row.database, best: row.best },
      ...{ tiltDeg: row.tiltDeg, facingDeg: row.facingDeg },
      ...{ kwhPerKwp: row.kwhPerKwp, monthsPerKwp: row.monthsPerKwp, parts: partsOf(row) },
    }));
  }
}
