import { Inject, Injectable } from '@nestjs/common';
import type { ProjectDetail } from '@raylinea/contracts';
import { type TenantPool, tenant } from '@raylinea/db';
import type { CrewMessageRules, FormatPack } from '@raylinea/domain';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { eq } from 'drizzle-orm';
import type { ProjectReader } from './internal/reader';
import { loadProjectDetail } from './projects.detail.repository';

/** One project read on its own transaction, and the company name its handover message signs. */
@Injectable()
export class ProjectsDetailReadRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  detail(
    reader: ProjectReader,
    projectId: string,
    formats: FormatPack,
    crewRules: CrewMessageRules | null = null,
  ): Promise<ProjectDetail | null> {
    return this.db.withTenantTransaction(reader.tenantId, (tx) =>
      loadProjectDetail(tx, reader, projectId, formats, 'scoped', crewRules),
    );
  }

  companyNameOf(tenantId: string): Promise<string> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [own] = await tx
        .select({ name: tenant.companyName })
        .from(tenant)
        .where(eq(tenant.id, tenantId));
      if (own === undefined) throw new Error(`no company ${tenantId} to sign a message`);
      return own.name;
    });
  }
}
