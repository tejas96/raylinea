import { Inject, Injectable } from '@nestjs/common';
import { type Db, energyEstimate } from '@raylinea/db/studio';
import type { Coordinate, EnergyDatabase, MonthlyFigures } from '@raylinea/domain';
import { ADMIN_DB } from '@raylinea/server/db/admin.token';

/**
 * Keeps what the energy source answered for a point: global reference data the
 * runtime role may only read, so the server's own fill writes it on the admin path. A point
 * answered twice at once keeps the first answer.
 */
@Injectable()
export class EnergyEstimateAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async keep(
    point: Coordinate,
    answer: { readonly database: EnergyDatabase; readonly yieldPerKwp: MonthlyFigures },
    askedAt: Date,
  ): Promise<void> {
    await this.db
      .insert(energyEstimate)
      .values({
        latitude: point.latitude,
        longitude: point.longitude,
        database: answer.database,
        yieldPerKwp: answer.yieldPerKwp,
        askedAt,
      })
      .onConflictDoNothing();
  }
}
