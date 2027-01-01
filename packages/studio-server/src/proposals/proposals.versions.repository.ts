import { Inject, Injectable } from '@nestjs/common';
import { proposal, proposalVersion, type TenantPool } from '@raylinea/db/studio';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq } from 'drizzle-orm';
import { deal, dealHost, dealRows, itsDeal, type ReadyNotice } from '../deal/deal.public';
import { type ServedVersion, versionById } from './proposals.link.repository';

/** A version read by its id alone — the PDF's steps and the print page, which carry no reader. */
@Injectable()
export class ProposalsVersionsRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  async exists(tenantId: string, versionId: string): Promise<boolean> {
    const rows = await this.db.withTenantTransaction(tenantId, (tx) =>
      tx
        .select({ id: proposalVersion.id })
        .from(proposalVersion)
        .where(and(eq(proposalVersion.tenantId, tenantId), eq(proposalVersion.id, versionId))),
    );
    return rows.length > 0;
  }

  byId(tenantId: string, versionId: string): Promise<ServedVersion | null> {
    return this.db.withTenantTransaction(tenantId, (tx) => versionById(tx, tenantId, versionId));
  }

  /**
   * Tells the host that the version's PDF could not be made, for whoever holds its deal. Nothing
   * when the version is gone.
   */
  async tellPdfFailed(
    tenantId: string,
    versionId: string,
    notice: ReadyNotice,
    at: Date,
  ): Promise<void> {
    await this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select({ proposalId: proposal.id, ownerUserId: deal.ownerUserId })
        .from(proposalVersion)
        .innerJoin(
          proposal,
          and(eq(proposal.id, proposalVersion.proposalId), eq(proposal.tenantId, tenantId)),
        )
        .innerJoin(dealRows(), itsDeal(proposal))
        .where(and(eq(proposalVersion.tenantId, tenantId), eq(proposalVersion.id, versionId)));
      if (row === undefined) return;
      const { proposalId, ownerUserId } = row;
      await dealHost().paperFailed(tx, { tenantId, ownerUserId }, proposalId, notice, at);
    });
  }
}
