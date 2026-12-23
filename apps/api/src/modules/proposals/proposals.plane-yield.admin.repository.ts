import { Inject, Injectable } from '@nestjs/common';
import { type Db, energyPlaneYield } from '@raylinea/db';
import type { Coordinate } from '@raylinea/domain';
import { ADMIN_DB } from '../../common/db/admin.token';
import type { KeptPlane } from './proposals.plane-yield.reference.repository';

/**
 * Keeps what the energy source answered for one plane of a point: global reference
 * data the runtime role may only read, so the server's own fill writes it on the admin path. A plane
 * answered twice at once keeps the first answer.
 */
@Injectable()
export class PlaneYieldAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async keep(point: Coordinate, plane: KeptPlane, askedAt: Date): Promise<void> {
    await this.db
      .insert(energyPlaneYield)
      .values({
        latitude: point.latitude,
        longitude: point.longitude,
        database: plane.database,
        best: plane.best,
        tiltDeg: plane.tiltDeg,
        facingDeg: plane.facingDeg,
        kwhPerKwp: plane.kwhPerKwp,
        askedAt,
      })
      .onConflictDoNothing();
  }
}
