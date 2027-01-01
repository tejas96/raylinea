import { Inject, Injectable } from '@nestjs/common';
import type { BomPaperContent } from '@raylinea/contracts';
import type { TenantPool } from '@raylinea/db/studio';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import type { PaperOf } from './internal/bom-paper';
import { paperSignsOf } from './internal/design-signs';
import { signsNowIn } from './studio.design-sign-log.repository';
import { type VersionAsk, versionIn } from './studio.design-version.repository';
import { paperKeptIn, type StoredPaper } from './studio.paper.repository';

export interface BomPaperToKeep {
  readonly designId: string;
  /** The save of the design it was counted from. */
  readonly saved: number;
  /** `null`: the page it comes from sends no count, so the paper is of no version. */
  readonly version: Omit<VersionAsk, 'designId' | 'saved'> | null;
  /** The paper, once it is known which version it is of and who signed that; whether it holds money is read from it. */
  readonly contentOf: (of: PaperOf) => BomPaperContent;
}

/** The BOM of a design as a paper is made of it, on the runtime pool. */
@Injectable()
export class StudioBomPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * Keeps the paper and the version of the design it is of, both or neither; `null`: the design or its site was
   * saved since it was counted, and nothing is kept.
   */
  keep(
    tenantId: string,
    { designId, saved, version, contentOf }: BomPaperToKeep,
    act: Act,
  ): Promise<Pick<StoredPaper<'bom'>, 'id' | 'content'> | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const of = version && (await versionIn(tx, tenantId, { designId, saved, ...version }, act));
      if (version !== null && of === null) return null;
      const content = contentOf(
        version && of
          ? {
              issue: { job: of.job, version: of.number },
              signs: paperSignsOf((await signsNowIn(tx, tenantId, designId, version.roofs)).signs),
            }
          : {},
      );
      const paper = { tenantId, designId, saved, versionId: of?.id, content };
      return paperKeptIn(tx, { ...paper, withRates: content.money !== null }, act);
    });
  }
}
