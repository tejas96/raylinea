import { Inject, Injectable } from '@nestjs/common';
import { type Db, energyPlaneYield } from '@raylinea/db';
import type { Coordinate, EnergyDatabase } from '@raylinea/domain';
import { and, desc, eq } from 'drizzle-orm';
import { REFERENCE_DB } from '../../common/db/reference.token';

/** What the energy source answered for one plane of a point: a year of 1 kWp at zero loss. */
export interface KeptPlane {
  readonly database: EnergyDatabase;
  /** The point's best plane: facing the equator, at the tilt the source picked. */
  readonly best: boolean;
  readonly tiltDeg: number;
  readonly facingDeg: number;
  readonly kwhPerKwp: number;
}

/**
 * The planes of a point, read back. No tenant predicate, and that is correct: a point
 * on the map belongs to no company and holds nothing of one.
 */
@Injectable()
export class PlaneYieldReferenceRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(REFERENCE_DB) private readonly db: Db) {}

  at(point: Coordinate): Promise<readonly KeptPlane[]> {
    return this.db
      .select({
        database: energyPlaneYield.database,
        best: energyPlaneYield.best,
        tiltDeg: energyPlaneYield.tiltDeg,
        facingDeg: energyPlaneYield.facingDeg,
        kwhPerKwp: energyPlaneYield.kwhPerKwp,
      })
      .from(energyPlaneYield)
      .where(
        and(
          eq(energyPlaneYield.latitude, point.latitude),
          eq(energyPlaneYield.longitude, point.longitude),
        ),
      )
      .orderBy(desc(energyPlaneYield.askedAt));
  }
}
