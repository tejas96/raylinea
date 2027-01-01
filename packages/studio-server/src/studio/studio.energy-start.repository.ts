import { Inject, Injectable } from '@nestjs/common';
import type { EnergyStartWire } from '@raylinea/contracts';
import { energyStart, type TenantPool } from '@raylinea/db/studio';
import { memberAct, recordAuditEntry } from '@raylinea/server/audit';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq, sql } from 'drizzle-orm';

/** The losses of a year that a company gives every new design, on the runtime pool. */
@Injectable()
export class StudioEnergyStartRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** `{}` where it gives none. */
  losses(tenantId: string): Promise<EnergyStartWire['losses']> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select({ losses: energyStart.losses })
        .from(energyStart)
        .where(eq(energyStart.tenantId, tenantId));
      return { ...row?.losses };
    });
  }

  /** The same ones given again write nothing, and none given where none were. */
  async save(tenantId: string, { losses }: EnergyStartWire, act: Act): Promise<void> {
    await this.db.withTenantTransaction(tenantId, async (tx) => {
      const set = { losses, updatedAt: new Date(act.now), updatedBy: act.actorUserId };
      const none = Object.keys(losses).length === 0;
      const [kept] = none
        ? await tx
            .update(energyStart)
            .set(set)
            .where(
              and(eq(energyStart.tenantId, tenantId), sql`${energyStart.losses} <> '{}'::jsonb`),
            )
            .returning({ id: energyStart.id })
        : await tx
            .insert(energyStart)
            .values({ tenantId, ...set })
            .onConflictDoUpdate({
              target: energyStart.tenantId,
              set,
              setWhere: sql`${energyStart.losses} is distinct from excluded.losses`,
            })
            .returning({ id: energyStart.id });
      if (kept === undefined) return;
      const subject = { kind: 'energy_start', ref: kept.id } as const;
      await recordAuditEntry(tx, memberAct('energy.start_saved', tenantId, subject, act));
    });
  }
}
