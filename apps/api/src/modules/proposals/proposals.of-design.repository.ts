import type { DesignProposalWrite } from '@raylinea/contracts';
import { type DbTransaction, designVersion, lead, proposal } from '@raylinea/db';
import {
  designMonthsStated,
  type HouseWanted,
  isClosedState,
  NOTHING_WANTED,
  type ProposalStatus,
  yearlyKwh,
} from '@raylinea/domain';
import { fieldSetOf, proposalDesignOf } from '@raylinea/domain/server';
import { and, desc, eq, notInArray, sql } from 'drizzle-orm';
import { findLeadInScope, type LeadReader } from '../crm/crm.public';
import { openDraftOf } from './proposals.draft-writes.repository';
import { type ProposalRecord, proposalInScope } from './proposals.facts.repository';
import { houseWantedOf } from './proposals.house.repository';
import { versionOf } from './proposals.track.repository';

/* Which proposal a design has, and which one an act on the design's screen is of. */

/** A proposal of these is over: the design makes a new one. */
const OVER = ['withdrawn', 'superseded'] as const satisfies readonly ProposalStatus[];

/** Which proposal an act of the design's screen is of. */
export type Asked =
  /** The lead's open draft, or the one asked for by name. */
  | { readonly is: 'fill'; readonly stored: ProposalRecord }
  /** It was generated already: it opens as it stands. */
  | { readonly is: 'open'; readonly proposalId: string }
  | { readonly is: 'new' }
  | { readonly is: 'none' };

/** What the screen of a design says of its proposal. */
export interface DesignsStand {
  readonly closed: boolean;
  readonly proposal: Awaited<ReturnType<typeof newestOf>>;
  /** The year it states, where that is its design's own. */
  readonly yearlyKwh: number | null;
  /** The version of the design that the customer has; `null`: nothing was shared. */
  readonly sentVersion: number | null;
  /** What the version it stands on still lacks of its pictures. */
  readonly wanted: HouseWanted;
}

/**
 * The proposal a design has: its open draft, else the newest that is not over; with the version of the design
 * that its customer has. `null` when the lead is not the reader's to see.
 */
export async function standOfDesign(
  tx: DbTransaction,
  reader: LeadReader,
  leadId: string,
  designId: string,
): Promise<DesignsStand | null> {
  const { tenantId } = reader;
  if ((await findLeadInScope(tx, reader, leadId)) === null) return null;
  const [on] = await tx
    .select({ state: lead.lifecycleState })
    .from(lead)
    .where(and(eq(lead.tenantId, tenantId), eq(lead.id, leadId)));
  const proposal = await newestOf(tx, tenantId, designId);
  const shared = proposal?.sharedVersion ?? null;
  const sent =
    proposal === null || shared === null
      ? null
      : await versionOf(tx, tenantId, proposal.id, shared);
  return {
    closed: isClosedState(on?.state ?? null),
    proposal,
    yearlyKwh: proposal && designsYear(proposal),
    sentVersion: sent?.snapshot.design?.version ?? null,
    wanted:
      proposal === null
        ? NOTHING_WANTED
        : await houseWantedOf(tx, tenantId, proposal.designVersionId),
  };
}

function designsYear({ fieldSet, design }: NonNullable<DesignsStand['proposal']>): number | null {
  const months = designMonthsStated(fieldSetOf(fieldSet), proposalDesignOf(design));
  return months && yearlyKwh(months);
}

async function newestOf(tx: DbTransaction, tenantId: string, designId: string) {
  const [found] = await tx
    .select({
      id: proposal.id,
      number: proposal.number,
      status: proposal.status,
      latestVersion: proposal.latestVersion,
      sharedVersion: proposal.sharedVersion,
      designVersionId: designVersion.id,
      version: designVersion.number,
      fieldSet: proposal.fieldSet,
      design: proposal.design,
    })
    .from(proposal)
    .innerJoin(
      designVersion,
      and(
        eq(designVersion.id, proposal.designVersionId),
        eq(designVersion.tenantId, proposal.tenantId),
      ),
    )
    .where(
      and(
        eq(proposal.tenantId, tenantId),
        eq(designVersion.designId, designId),
        notInArray(proposal.status, [...OVER]),
      ),
    )
    // The one never generated is what the person works on now.
    .orderBy(
      sql`${proposal.latestVersion} is null desc`,
      desc(proposal.updatedAt),
      desc(proposal.id),
    )
    .limit(1);
  return found ?? null;
}

/** Which proposal the act is of. The caller holds the lead. */
export async function askedFor(
  tx: DbTransaction,
  reader: LeadReader,
  on: {
    readonly leadId: string;
    readonly designId: string;
    readonly ask: DesignProposalWrite['act'];
  },
): Promise<Asked> {
  const { tenantId } = reader;
  const own = await newestOf(tx, tenantId, on.designId);
  const draftId = await openDraftOf(tx, tenantId, on.leadId);
  const held = async (proposalId: string): Promise<Asked> => {
    const stored = await proposalInScope(tx, reader, proposalId, true);
    return stored === null ? { is: 'none' } : { is: 'fill', stored };
  };
  if (on.ask.do !== 'open') {
    // Only the draft of this lead, or the proposal this design has: no other one is filled from here.
    const { proposalId } = on.ask;
    return proposalId === own?.id || proposalId === draftId ? held(proposalId) : { is: 'none' };
  }
  if (own !== null && own.latestVersion !== null) return { is: 'open', proposalId: own.id };
  return draftId === null ? { is: 'new' } : held(draftId);
}
