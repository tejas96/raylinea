import { Inject, Injectable } from '@nestjs/common';
import type { Task } from '@raylinea/contracts';
import { acceptanceRecord, proposalVersion, type TenantPool } from '@raylinea/db/studio';
import type { FormatPack } from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import {
  companyOwner,
  type NamedPerson,
  personNamed,
} from '@raylinea/server/db/members.repository';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq } from 'drizzle-orm';
import { type DealHost, dealHost } from '../deal/deal.public';
import {
  type DealRecord,
  dealOf,
  type ProposalRecord,
  proposalInScope,
} from './proposals.facts.repository';
import {
  type LinkEvidence,
  linkEvidenceOf,
  linksOfDeal,
  sharesOf,
  type VersionRow,
  versionOf,
  versionsOf,
} from './proposals.track.repository';

/** Everything one proposal's screens read of the store, from one tenant transaction. */
export interface ProposalFacts {
  readonly proposal: ProposalRecord;
  readonly deal: DealRecord;
  /** The company's EPC Owner; `null` only for a company with no active one. */
  readonly owner: NamedPerson | null;
  /** Who made the proposal — the cover's "Prepared by" until a version names its generator. */
  readonly maker: NamedPerson;
  readonly versions: readonly VersionRow[];
  readonly shares: Awaited<ReturnType<typeof sharesOf>>;
  /** The versions the customer accepted, by number. */
  readonly accepted: ReadonlyMap<number, Date>;
  readonly evidence: LinkEvidence;
  readonly links: { readonly count: number; readonly labels: string[] };
  readonly project: Awaited<ReturnType<DealHost['projectOf']>>;
  /** What somebody has to do next about this deal's proposal. */
  readonly followUp: Task | null;
}

/** One version, frozen, with the proposal it belongs to. */
export interface VersionFacts extends ProposalFacts {
  readonly frozen: NonNullable<Awaited<ReturnType<typeof versionOf>>>;
  readonly before: Awaited<ReturnType<typeof versionOf>>;
}

/**
 * A proposal's reads on the runtime pool: visible exactly where its deal is, so one
 * out of the reader's scope and another company's answer alike — `null`, a 404.
 */
@Injectable()
export class ProposalsReadRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  facts(reader: Reader, proposalId: string, formats: FormatPack): Promise<ProposalFacts | null> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const found = await proposalInScope(tx, reader, proposalId);
      if (found === null) return null;
      const accepted = await tx
        .select({ version: proposalVersion.version, acceptedAt: acceptanceRecord.acceptedAt })
        .from(acceptanceRecord)
        .innerJoin(proposalVersion, eq(proposalVersion.id, acceptanceRecord.proposalVersionId))
        .where(
          and(eq(acceptanceRecord.tenantId, tenantId), eq(acceptanceRecord.proposalId, found.id)),
        );
      return {
        proposal: found,
        deal: await dealOf(tx, tenantId, found.dealId, formats),
        owner: await companyOwner(tx, tenantId),
        maker: await personNamed(tx, found.createdBy),
        versions: await versionsOf(tx, tenantId, found.id),
        shares: await sharesOf(tx, tenantId, found.id),
        accepted: new Map(accepted.map((row) => [row.version, row.acceptedAt])),
        evidence: await linkEvidenceOf(tx, tenantId, found),
        links: await linksOfDeal(tx, tenantId, found.dealId),
        project: await dealHost().projectOf(tx, tenantId, found.dealId),
        followUp: await dealHost().followUpOf(tx, tenantId, found.dealId),
      };
    });
  }

  /** A person of this company as a message names them: the sender's own number. */
  person(tenantId: string, userId: string): Promise<NamedPerson> {
    return this.db.withTenantTransaction(tenantId, (tx) => personNamed(tx, userId));
  }

  /** One version with the one before it, for its document and what moved. */
  async version(
    reader: Reader,
    proposalId: string,
    version: number,
    formats: FormatPack,
  ): Promise<VersionFacts | null> {
    const facts = await this.facts(reader, proposalId, formats);
    if (facts === null) return null;
    return this.db.withTenantTransaction(reader.tenantId, async (tx) => {
      const frozen = await versionOf(tx, reader.tenantId, proposalId, version);
      if (frozen === null) return null;
      const before =
        version > 1 ? await versionOf(tx, reader.tenantId, proposalId, version - 1) : null;
      return { ...facts, frozen, before };
    });
  }
}
