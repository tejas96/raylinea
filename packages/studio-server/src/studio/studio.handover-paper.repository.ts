import { Inject, Injectable } from '@nestjs/common';
import type { TenantPool } from '@raylinea/db/studio';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { type StageDrawn, stageDrawnIn } from './studio.design-stage.repository';
import type { VersionAsk } from './studio.design-version.repository';
import { type VersionToSign, versionDrawnIn } from './studio.drawings-paper.repository';

/** The versions that the papers after the build are of, on the runtime pool. */
@Injectable()
export class StudioHandoverPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * The design's version as it stands, and what its drawings are for. It is kept before anything is worked out: no
   * row is locked meanwhile. `null`: the design or its site was saved since the person looked, and nothing is kept.
   */
  versionOf(
    tenantId: string,
    ask: VersionAsk,
    act: Act,
  ): Promise<(VersionToSign & Pick<StageDrawn, 'stage' | 'crewVersion'>) | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const of = await versionDrawnIn(tx, tenantId, ask, act);
      if (of === null) return null;
      const { stage, crewVersion } = await stageDrawnIn(tx, tenantId, ask);
      return { ...of, stage, crewVersion };
    });
  }
}
