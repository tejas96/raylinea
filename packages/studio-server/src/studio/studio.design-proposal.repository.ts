import { Inject, Injectable } from '@nestjs/common';
import type { DbTransaction, TenantPool } from '@raylinea/db/studio';
import type { RoofFacts } from '@raylinea/domain';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import type { DesignCompared } from '../proposals/proposals.public';
import { drawnSame, placeText, versionAndNow } from './studio.design-version.repository';

/** The drawings compared that are remembered: a proposal is read again at each step a person saves. */
const REMEMBERED = 500;

/** Whether a design is still as a proposal took it. */
@Injectable()
export class StudioDesignProposalRepository {
  /** By version and save: neither of the two drawings ever changes. */
  private readonly drawings = new Map<string, boolean>();

  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  compared(tenantId: string, versionId: string, roofs: RoofFacts): Promise<DesignCompared> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const both = await versionAndNow(tx, tenantId, versionId);
      if (both === null) throw new Error('a proposal stands on a version that is not there');
      const { site, siteNow, saved: kept, savedNow: saved } = both;
      if (placeText(site) !== placeText(siteNow)) return { saved, changed: true };
      const same =
        kept === saved || (await this.drawnAs(tx, { tenantId, versionId, saved }, roofs));
      return { saved, changed: !same };
    });
  }

  private async drawnAs(
    tx: DbTransaction,
    { tenantId, versionId, saved }: { tenantId: string; versionId: string; saved: number },
    roofs: RoofFacts,
  ): Promise<boolean> {
    const key = `${versionId} ${saved}`;
    const known = this.drawings.get(key);
    if (known !== undefined) return known;
    const same = await drawnSame(tx, tenantId, versionId, roofs);
    const [oldest] = this.drawings.keys();
    if (this.drawings.size >= REMEMBERED && oldest !== undefined) this.drawings.delete(oldest);
    this.drawings.set(key, same);
    return same;
  }
}
