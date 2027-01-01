import {
  acceptanceRecord,
  type DbTransaction,
  proposal,
  proposalVersion,
} from '@raylinea/db/studio';
import {
  forecastStageOf,
  type LeadStage,
  minorUnits,
  type OpenProposalValue,
  PROPOSAL_STATUSES_ON_A_LINK,
  type ProposalVersionSnapshot,
  proposalStandingOf,
  type WonBasis,
  wonBasisOf,
} from '@raylinea/domain';
import { versionSnapshotOf } from '@raylinea/domain/server';
import { and, count, desc, eq, inArray, isNotNull, isNull, type SQL, sql } from 'drizzle-orm';
import { deal, dealRows, itsDeal } from '../deal/deal.public';
import { versionOnLink } from './proposals.on-link.repository';

/*
 * What the deal's later steps read of its proposals, each on the CALLER's
 * transaction: the basis Mark won opens on, and what the open proposals are worth. Nothing here
 * weights or sums a figure — domain's `pipelineForecast` does.
 */

/** The version Mark won takes its value and its payment plan from. */
export interface AcceptedVersion {
  readonly proposalId: string;
  readonly versionId: string;
  readonly version: number;
  readonly payableMinor: number;
  readonly snapshot: ProposalVersionSnapshot;
  readonly acceptedAt: Date;
}

export interface WonBasisOfLead {
  readonly basis: WonBasis;
  /** The accepted version behind the basis: the one that stands, or the earlier one a newer share left unanswered. */
  readonly accepted: AcceptedVersion | null;
}

/**
 * The basis Mark won opens on, read from the deal itself: the deal's live proposal,
 * and the newest version of it the customer accepted. Only an acceptance of the latest shared
 * version pre-fills the win; the server refuses a value or a version that disagrees.
 */
export async function wonBasisOfLead(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<WonBasisOfLead> {
  const [live] = await tx
    .select({
      id: proposal.id,
      status: proposal.status,
      latestVersion: proposal.latestVersion,
      sharedVersion: proposal.sharedVersion,
      answer: proposal.answer,
    })
    .from(proposal)
    .where(
      and(
        eq(proposal.tenantId, tenantId),
        eq(proposal.dealId, dealId),
        inArray(proposal.status, [...PROPOSAL_STATUSES_ON_A_LINK]),
      ),
    )
    .orderBy(desc(proposal.sharedAt), desc(proposal.id))
    .limit(1);
  if (live === undefined) return { basis: { kind: 'no_acceptance' }, accepted: null };
  const [accepted] = await tx
    .select({
      proposalId: proposalVersion.proposalId,
      versionId: proposalVersion.id,
      version: proposalVersion.version,
      payableMinor: proposalVersion.payableMinor,
      snapshot: proposalVersion.snapshot,
      acceptedAt: acceptanceRecord.acceptedAt,
    })
    .from(acceptanceRecord)
    .innerJoin(proposalVersion, eq(proposalVersion.id, acceptanceRecord.proposalVersionId))
    .where(and(eq(acceptanceRecord.tenantId, tenantId), eq(acceptanceRecord.proposalId, live.id)))
    .orderBy(desc(proposalVersion.version))
    .limit(1);
  const basis = wonBasisOf(live, accepted?.version ?? null);
  const read =
    accepted === undefined ? null : { ...accepted, snapshot: versionSnapshotOf(accepted.snapshot) };
  return { basis, accepted: basis.kind === 'no_acceptance' ? null : read };
}

/**
 * Whether the proposal's deal is won, for a query that joins `dealRows()`. Such a proposal is no
 * longer open — a version shared after Won waits only to be put in force, and the link serves the
 * project, so it is never opened or answered — whatever its status reads. Every open count reads
 * this one predicate: the forecast, the stage values, "not opened" and the list's chips.
 */
export const dealWon: SQL = isNotNull(deal.wonAt);

/**
 * Which proposals the forecast and the stage values count — the one predicate both read: each
 * deal's live proposal that is shared or accepted, at its latest SHARED version, on a deal not yet
 * won. A snoozed or dormant deal's proposal counts: it is still open on the customer's link and can
 * still be accepted ("each open proposal"). `deals` narrows it to a reader's deals
 * (`dealInReach`).
 */
function openProposalsWhere(tenantId: string, deals: SQL | undefined) {
  return and(
    eq(proposal.tenantId, tenantId),
    inArray(proposal.status, ['shared', 'accepted']),
    isNull(deal.wonAt),
    deals,
  );
}

const onSharedVersion = and(
  eq(proposalVersion.proposalId, proposal.id),
  eq(proposalVersion.tenantId, proposal.tenantId),
  eq(proposalVersion.version, versionOnLink),
);
const summedPayable = sql<string>`coalesce(sum(${proposalVersion.payableMinor}), 0)`;

/**
 * The open proposals the forecast weighs, grouped by where they stand and
 * summed in the database; domain's `pipelineForecast` alone weighs them.
 */
export async function openProposalValues(
  tx: DbTransaction,
  tenantId: string,
  deals?: SQL,
): Promise<readonly OpenProposalValue[]> {
  const opened = sql<boolean>`${proposal.openedAt} is not null`;
  const changeAsked = sql<boolean>`${proposal.answer} is not distinct from 'negotiate'`;
  const rows = await tx
    .select({ status: proposal.status, opened, changeAsked, n: count(), payable: summedPayable })
    .from(proposal)
    .innerJoin(dealRows(), itsDeal(proposal))
    .innerJoin(proposalVersion, onSharedVersion)
    .where(openProposalsWhere(tenantId, deals))
    .groupBy(proposal.status, opened, changeAsked);
  return rows.flatMap((row): OpenProposalValue[] => {
    const stage = forecastStageOf(
      proposalStandingOf({
        status: row.status,
        generated: true,
        opened: row.opened,
        changeAsked: row.changeAsked,
        won: false,
      }),
    );
    return stage === null ? [] : [{ stage, count: row.n, value: minorUnits(Number(row.payable)) }];
  });
}

/** The open proposals at one funnel stage: how many, and their latest shared payables summed. */
export interface OpenProposalStageValue {
  readonly stage: LeadStage;
  readonly count: number;
  readonly payableMinor: number;
}

/**
 * What each funnel stage's open proposals are worth: the same proposals the forecast
 * weighs, by their deal's stage, summed in the database.
 */
export async function openProposalStageValues(
  tx: DbTransaction,
  tenantId: string,
  deals?: SQL,
): Promise<readonly OpenProposalStageValue[]> {
  const rows = await tx
    .select({ stage: deal.stage, n: count(), payable: summedPayable })
    .from(proposal)
    .innerJoin(dealRows(), itsDeal(proposal))
    .innerJoin(proposalVersion, onSharedVersion)
    .where(openProposalsWhere(tenantId, deals))
    .groupBy(deal.stage);
  return rows.map((row) => ({ stage: row.stage, count: row.n, payableMinor: Number(row.payable) }));
}

/** A shared proposal its customer has not opened — what the owner's "what needs you" lists. */
export interface UnopenedProposal {
  readonly proposalId: string;
  readonly dealId: string;
  readonly sharedAt: Date;
}

/**
 * The shared proposals nobody has opened: how many, and the one waiting longest. One leaves when
 * its link is first opened, or when its deal is won (`dealWon`). Counted, never listed — a company's whole backlog is never read.
 */
export async function unopenedProposals(
  tx: DbTransaction,
  tenantId: string,
  deals?: SQL,
): Promise<{ readonly count: number; readonly oldest: UnopenedProposal | null }> {
  const waiting = and(
    eq(proposal.tenantId, tenantId),
    eq(proposal.status, 'shared'),
    isNotNull(proposal.sharedAt),
    isNull(proposal.openedAt),
    isNull(proposal.answer),
    isNull(deal.wonAt),
    deals,
  );
  const [counted] = await tx
    .select({ n: count() })
    .from(proposal)
    .innerJoin(dealRows(), itsDeal(proposal))
    .where(waiting);
  const [oldest] = await tx
    .select({ proposalId: proposal.id, dealId: proposal.dealId, sharedAt: proposal.sharedAt })
    .from(proposal)
    .innerJoin(dealRows(), itsDeal(proposal))
    .where(waiting)
    .orderBy(proposal.sharedAt, proposal.id)
    .limit(1);
  return {
    count: counted?.n ?? 0,
    oldest:
      oldest === undefined || oldest.sharedAt === null
        ? null
        : { proposalId: oldest.proposalId, dealId: oldest.dealId, sharedAt: oldest.sharedAt },
  };
}
