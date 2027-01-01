import { Inject, Injectable } from '@nestjs/common';
import type { PaperSigns } from '@raylinea/contracts';
import type { TenantPool } from '@raylinea/db/studio';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { paperSignsOf } from './internal/design-signs';
import { signsNowIn } from './studio.design-sign-log.repository';
import type { VersionAsk } from './studio.design-version.repository';
import { type VersionToSign, versionDrawnIn } from './studio.drawings-paper.repository';

/** The version that a report is of, and who signed it that moment. */
interface VersionToSay extends VersionToSign {
  readonly signs: PaperSigns;
}

/** The versions that the design basis reports of a company are of, on the runtime pool. */
@Injectable()
export class StudioBasisPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * The design's version as it stands, kept before anything is worked out: no row is locked meanwhile. `null`: the
   * design or its site was saved since the person looked, and nothing is kept.
   */
  versionOf(tenantId: string, ask: VersionAsk, act: Act): Promise<VersionToSay | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const of = await versionDrawnIn(tx, tenantId, ask, act);
      if (of === null) return null;
      const { signs } = await signsNowIn(tx, tenantId, ask.designId, ask.roofs);
      return { ...of, signs: paperSignsOf(signs) };
    });
  }
}
