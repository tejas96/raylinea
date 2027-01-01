import { Inject, Injectable } from '@nestjs/common';
import { designPaper, type TenantPool } from '@raylinea/db/studio';
import { programNumbersFrom, type RoofFacts } from '@raylinea/domain';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq } from 'drizzle-orm';
import { isDrawnSame, type SignedOn } from './internal/design-signs';
import { designNowIn, versionsIn } from './studio.design-sign-log.repository';

/** The design that files for other programs are made of, on the runtime pool. */
@Injectable()
export class StudioDesignProgramsRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * The design that a drawings paper is of. As it is saved now where that has the same drawings: another colour of a
   * roof makes no new version, and the 3D shows it. Else as its version has it, with the numbers that are typed for
   * PVsyst now: they make no new version either. `null`: the paper names none.
   */
  designOf(
    tenantId: string,
    { id: paperId, designId }: { readonly id: string; readonly designId: string },
    roofs: RoofFacts,
  ): Promise<SignedOn | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [of] = await tx
        .select({ id: designPaper.designVersionId })
        .from(designPaper)
        .where(and(eq(designPaper.tenantId, tenantId), eq(designPaper.id, paperId)));
      const id = of?.id ?? null;
      const kept = id === null ? undefined : (await versionsIn(tx, tenantId, [id])).get(id);
      if (kept === undefined) return null;
      const { now } = await designNowIn(tx, tenantId, designId);
      if (now === null) return kept;
      return {
        ...kept,
        document: isDrawnSame(kept, now, roofs)
          ? now.document
          : programNumbersFrom(kept.document, now.document),
      };
    });
  }
}
