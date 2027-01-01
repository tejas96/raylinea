import { Inject, Injectable } from '@nestjs/common';
import { type Db, energyPlaneYield } from '@raylinea/db/studio';
import type { Coordinate } from '@raylinea/domain';
import { ADMIN_DB } from '@raylinea/server/db/admin.token';
import { sql } from 'drizzle-orm';
import type { KeptPlane } from './proposals.plane-yield.reference.repository';

/**
 * Keeps what the energy source answered for one plane of a point: global reference
 * data the runtime role may only read, so the server's own fill writes it on the admin path. A plane
 * answered twice at once keeps the first answer; one kept before the source's own parts were gets this
 * answer whole, so its year and its parts are always of one answer.
 */
@Injectable()
export class PlaneYieldAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async keep(point: Coordinate, plane: KeptPlane, askedAt: Date): Promise<void> {
    const { parts } = plane;
    const said = {
      ...{ kwhPerKwp: plane.kwhPerKwp, monthsPerKwp: plane.monthsPerKwp },
      ...{ sunKwhM2: parts?.sunKwhM2 ?? null, anglePercent: parts?.anglePercent ?? null },
      spreadKwh: parts?.spreadKwh ?? null,
      ...{ yearFrom: parts?.years?.from ?? null, yearTo: parts?.years?.to ?? null },
      askedAt,
    };
    await this.db
      .insert(energyPlaneYield)
      .values({
        ...{ latitude: point.latitude, longitude: point.longitude, database: plane.database },
        ...{ best: plane.best, tiltDeg: plane.tiltDeg, facingDeg: plane.facingDeg },
        ...said,
      })
      .onConflictDoUpdate({
        target: [
          energyPlaneYield.latitude,
          energyPlaneYield.longitude,
          energyPlaneYield.database,
          energyPlaneYield.best,
          energyPlaneYield.tiltDeg,
          energyPlaneYield.facingDeg,
        ],
        set: said,
        setWhere: sql`${energyPlaneYield.sunKwhM2} is null and excluded.sun_kwh_m2 is not null`,
      });
  }
}
