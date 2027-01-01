import { Inject, Injectable } from '@nestjs/common';
import type { EnergyStartWire } from '@raylinea/contracts';
import type { Act } from '@raylinea/server/auth/session-context';
import { StudioEnergyStartRepository } from './studio.energy-start.repository';

/** The losses of a year that every new design of a company starts with. */
@Injectable()
export class StudioEnergyStartService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioEnergyStartRepository) private readonly rows: StudioEnergyStartRepository,
  ) {}

  async start(tenantId: string): Promise<EnergyStartWire> {
    return { losses: await this.rows.losses(tenantId) };
  }

  save(tenantId: string, start: EnergyStartWire, act: Act): Promise<void> {
    return this.rows.save(tenantId, start, act);
  }
}
