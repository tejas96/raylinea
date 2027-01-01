import { Inject, Injectable } from '@nestjs/common';
import type { EnergyPaperContent } from '@raylinea/contracts';
import type { TenantPool } from '@raylinea/db/studio';
import type { PrintedSun } from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { housePicturedOf } from '../proposals/proposals.public';
import { type VersionAsk, versionIn } from './studio.design-version.repository';
import { paperKeptIn, type StoredPaper } from './studio.paper.repository';

/** What only the write knows of the paper: which version of the design it is of, and the sun that this one keeps. */
export interface EnergyPaperOf {
  readonly issue: EnergyPaperContent['issue'];
  readonly shade: PrintedSun | null;
}

type EnergyPaperKept =
  | ({ readonly answer: 'made' } & Pick<StoredPaper<'energy'>, 'id' | 'content'>)
  | { readonly answer: 'shade_wanted'; readonly versionId: string };

/** A design's year as a paper is made of it, on the runtime pool. */
@Injectable()
export class StudioEnergyPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * Keeps the paper and the version of the design it is of; the version alone where the page of its shade waits for
   * pictures. `null`: the design or its site was saved since it was counted, and nothing is kept.
   */
  keep(
    tenantId: string,
    {
      version,
      waitsForShade,
      contentOf,
    }: {
      readonly version: VersionAsk;
      /** No paper before the version has the pictures of its shade. */
      readonly waitsForShade: boolean;
      readonly contentOf: (of: EnergyPaperOf) => EnergyPaperContent;
    },
    act: Act,
  ): Promise<EnergyPaperKept | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const of = await versionIn(tx, tenantId, version, act);
      if (of === null) return null;
      const { sun: shade } = await housePicturedOf(tx, tenantId, of.id);
      if (shade === null && waitsForShade) return { answer: 'shade_wanted', versionId: of.id };
      const content = contentOf({ issue: { job: of.job, version: of.number }, shade });
      const { designId, saved } = version;
      const paper = { tenantId, designId, saved, versionId: of.id, content, withRates: false };
      return { answer: 'made', ...(await paperKeptIn(tx, paper, act)) };
    });
  }
}
