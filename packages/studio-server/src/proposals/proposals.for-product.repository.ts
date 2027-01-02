import { Inject, Injectable } from '@nestjs/common';
import {
  customerLink,
  type DbTransaction,
  linkEvent,
  proposal,
  proposalShare,
  proposalVersion,
  type TenantPool,
} from '@raylinea/db/studio';
import {
  type LinkEventType,
  type ProposalAnswer,
  type ProposalStanding,
  type ProposalVersionSnapshot,
  proposalStandingOf,
  versionAwaitingShare,
} from '@raylinea/domain';
import { proposalNumberOf, versionSnapshotOf } from '@raylinea/domain/server';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { dealContact, dealContactRows, dealHost } from '../deal/deal.public';
import { dealIdOfProposal } from './proposals.facts.repository';
import { versionOnLink } from './proposals.on-link.repository';

/** One version, frozen, with the moment of its first share. */
export interface FrozenRead {
  readonly id: string;
  readonly version: number;
  readonly madeAt: Date;
  readonly sentAt: Date | null;
  readonly snapshot: ProposalVersionSnapshot;
}

/** A proposal, and how far it is. */
export interface ProposalStands {
  readonly id: string;
  readonly number: string | null;
  readonly standing: ProposalStanding;
  readonly sentVersion: number | null;
  /** One that was made and waits to be sent; `null`: none. */
  readonly newerVersion: number | null;
  readonly updatedAt: Date;
}

/** One answer of the customer on a link. */
export interface AnswerRead {
  readonly version: number;
  readonly answer: ProposalAnswer;
  readonly at: Date;
  readonly words: string | null;
  readonly link: { readonly label: string; readonly contactName: string | null };
}

/** `frozen`: the version that the customer has, else the newest; `null`: a draft. */
export type ProposalOfDeal = ProposalStands & { readonly frozen: FrozenRead | null };

export interface ProposalWhole extends ProposalStands {
  /** The newest first. */
  readonly versions: readonly FrozenRead[];
  /** The oldest first. */
  readonly answers: readonly AnswerRead[];
}

const ANSWER_OF = {
  accepted: 'accept',
  negotiate_requested: 'negotiate',
  declined: 'decline',
} as const satisfies Partial<Record<LinkEventType, ProposalAnswer>>;
type AnswerEvent = keyof typeof ANSWER_OF;
const ANSWER_EVENTS = Object.keys(ANSWER_OF) as AnswerEvent[];

/** What a product reads of the proposals of its deals. Every figure is a frozen version's, never a draft's. */
@Injectable()
export class ProposalsForProductRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** The proposals of a deal, the newest change first. */
  ofDeal(tenantId: string, dealId: string): Promise<readonly ProposalOfDeal[]> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const rows = await tx
        .select({ proposal: proposalColumns, frozen: frozenColumns })
        .from(proposal)
        .leftJoin(
          proposalVersion,
          and(
            eq(proposalVersion.tenantId, proposal.tenantId),
            eq(proposalVersion.proposalId, proposal.id),
            eq(proposalVersion.version, versionOnLink),
          ),
        )
        .where(and(eq(proposal.tenantId, tenantId), eq(proposal.dealId, dealId)))
        .orderBy(desc(proposal.updatedAt), desc(proposal.id));
      const won = (await dealHost().wonOf(tx, tenantId, dealId)) !== null;
      const shares = await sharesOfDeal(tx, tenantId, dealId);
      return rows.map((row) => ({
        ...standsOf(row.proposal, won, shares),
        frozen: row.frozen && frozenOf(row.frozen, row.proposal.id, shares),
      }));
    });
  }

  /** Whether the proposal is of this deal. */
  isOfDeal(tenantId: string, dealId: string, proposalId: string): Promise<boolean> {
    return this.db.withTenantTransaction(
      tenantId,
      async (tx) => (await dealIdOfProposal(tx, tenantId, proposalId)) === dealId,
    );
  }

  /** One proposal of this deal with all its versions; `null`: the deal has no such one. */
  one(tenantId: string, dealId: string, proposalId: string): Promise<ProposalWhole | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select(proposalColumns)
        .from(proposal)
        .where(
          and(
            eq(proposal.tenantId, tenantId),
            eq(proposal.id, proposalId),
            eq(proposal.dealId, dealId),
          ),
        );
      if (row === undefined) return null;
      const won = (await dealHost().wonOf(tx, tenantId, dealId)) !== null;
      const shares = await sharesOfDeal(tx, tenantId, dealId);
      const versions = await tx
        .select(frozenColumns)
        .from(proposalVersion)
        .where(
          and(eq(proposalVersion.tenantId, tenantId), eq(proposalVersion.proposalId, proposalId)),
        )
        .orderBy(desc(proposalVersion.version));
      const answers = await answersOfDeal(tx, tenantId, dealId);
      return {
        ...standsOf(row, won, shares),
        versions: versions.map((one) => frozenOf(one, proposalId, shares)),
        answers: answers.filter((answer) => servedAt(shares, answer)?.proposalId === proposalId),
      };
    });
  }
}

const proposalColumns = {
  id: proposal.id,
  number: proposal.number,
  status: proposal.status,
  latestVersion: proposal.latestVersion,
  sentVersion: proposal.sharedVersion,
  openedAt: proposal.openedAt,
  answer: proposal.answer,
  updatedAt: proposal.updatedAt,
};
type ProposalRow = Pick<
  typeof proposal.$inferSelect,
  'id' | 'number' | 'status' | 'latestVersion' | 'openedAt' | 'answer' | 'updatedAt'
> & { readonly sentVersion: number | null };

const frozenColumns = {
  id: proposalVersion.id,
  version: proposalVersion.version,
  madeAt: proposalVersion.generatedAt,
  snapshot: proposalVersion.snapshot,
};

function standsOf(row: ProposalRow, won: boolean, shares: readonly Share[]): ProposalStands {
  const { id, latestVersion, sentVersion, updatedAt } = row;
  const standing = proposalStandingOf({
    status: row.status,
    generated: latestVersion !== null,
    opened: row.openedAt !== null,
    changeAsked: row.answer === 'negotiate',
    won,
  });
  const sent = shares
    .filter(({ proposalId }) => proposalId === id)
    .map(({ version, sharedAt }) => ({ version, sharedAt: sharedAt.toISOString() }));
  const latest = latestVersion === null ? [] : [{ version: latestVersion, sharedAt: null }];
  return {
    ...{ id, standing, sentVersion, updatedAt },
    number: row.number === null ? null : proposalNumberOf(row.number),
    newerVersion: versionAwaitingShare(standing, [...latest, ...sent]),
  };
}

interface Share {
  readonly proposalId: string;
  readonly version: number;
  readonly sharedAt: Date;
}

function frozenOf(
  row: Pick<typeof proposalVersion.$inferSelect, 'id' | 'version' | 'snapshot'> & {
    readonly madeAt: Date;
  },
  proposalId: string,
  shares: readonly Share[],
): FrozenRead {
  const first = shares.find(
    (share) => share.proposalId === proposalId && share.version === row.version,
  );
  return { ...row, sentAt: first?.sharedAt ?? null, snapshot: versionSnapshotOf(row.snapshot) };
}

/** Every share on a deal, the oldest first. */
function sharesOfDeal(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<readonly Share[]> {
  return tx
    .select({
      proposalId: proposalShare.proposalId,
      version: proposalShare.version,
      sharedAt: proposalShare.sharedAt,
    })
    .from(proposalShare)
    .innerJoin(
      proposal,
      and(eq(proposal.id, proposalShare.proposalId), eq(proposal.tenantId, proposalShare.tenantId)),
    )
    .where(and(eq(proposalShare.tenantId, tenantId), eq(proposal.dealId, dealId)))
    .orderBy(asc(proposalShare.sharedAt), asc(proposalShare.id));
}

/**
 * Whose version an answer is of. An answer keeps the number alone, and the proposals of a deal count their
 * versions each from 1: a link serves one proposal at a time, so it is the last one shared before the answer.
 */
const servedAt = (shares: readonly Share[], { version, at }: AnswerRead): Share | undefined =>
  shares.findLast((share) => share.version === version && share.sharedAt <= at);

async function answersOfDeal(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<readonly AnswerRead[]> {
  const rows = await tx
    .select({
      version: linkEvent.proposalVersion,
      type: linkEvent.eventType,
      at: linkEvent.occurredAt,
      words: linkEvent.words,
      label: customerLink.label,
      contactName: dealContact.name,
    })
    .from(linkEvent)
    .innerJoin(
      customerLink,
      and(eq(customerLink.id, linkEvent.linkId), eq(customerLink.tenantId, linkEvent.tenantId)),
    )
    .leftJoin(
      dealContactRows(),
      and(
        eq(dealContact.id, customerLink.contactId),
        eq(dealContact.tenantId, customerLink.tenantId),
      ),
    )
    .where(
      and(
        eq(linkEvent.tenantId, tenantId),
        eq(customerLink.dealId, dealId),
        inArray(linkEvent.eventType, ANSWER_EVENTS),
      ),
    )
    .orderBy(asc(linkEvent.occurredAt), asc(linkEvent.id));
  return rows.flatMap(({ version, type, label, contactName, ...row }) =>
    version === null
      ? []
      : [
          {
            ...{ ...row, version, link: { label, contactName } },
            answer: ANSWER_OF[type as AnswerEvent],
          },
        ],
  );
}
