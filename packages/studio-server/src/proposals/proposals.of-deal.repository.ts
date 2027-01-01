import type { LeadProposals } from '@raylinea/contracts';
import { type DbTransaction, proposal, userAccount } from '@raylinea/db/studio';
import {
  draftProgress,
  isClosedState,
  liveOnItsLead,
  may,
  minorUnits,
  PROPOSAL_STATUSES_ON_A_LINK,
  type ProposalDealFacts,
  proposalStandingOf,
  statusWhenLeadCloses,
} from '@raylinea/domain';
import {
  fieldSetOf,
  minorUnitsToDecimal,
  proposalDesignOf,
  proposalNumberOf,
} from '@raylinea/domain/server';
import type { Reader } from '@raylinea/server/auth/reader';
import { memberNameOf } from '@raylinea/server/db/members.repository';
import { memberRefOf, type TenantMoney } from '@raylinea/server/wire-parts';
import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import { type DealRef, deal, dealOfCompany, dealRows, itsDeal } from '../deal/deal.public';
import { payableOnLink, versionOnLink } from './proposals.on-link.repository';

/*
 * A deal's proposals as the host's own page shows them, and what becomes of them when the host
 * closes the deal.
 */

/**
 * The deal's proposals section: its proposals newest first, each
 * with where it stands and — for a draft — how many of the eleven steps are complete; whether the
 * reader may start or withdraw one; and the live proposal another deal of the same customer holds.
 */
export async function dealProposalsOf(
  tx: DbTransaction,
  reader: Reader,
  dealId: string,
  money: TenantMoney,
): Promise<LeadProposals> {
  const { tenantId, rights } = reader;
  const own = await dealOfCompany(tx, tenantId, dealId);
  if (own === null) throw new Error(`deal ${dealId} is not of its company`);
  const rows = await tx
    .select({
      id: proposal.id,
      number: proposal.number,
      status: proposal.status,
      latestVersion: proposal.latestVersion,
      versionOnLink,
      openedAt: proposal.openedAt,
      answer: proposal.answer,
      fieldSet: proposal.fieldSet,
      design: proposal.design,
      payableMinor: payableOnLink,
      createdBy: proposal.createdBy,
      creatorName: memberNameOf(userAccount),
      createdAt: proposal.createdAt,
      updatedAt: proposal.updatedAt,
    })
    .from(proposal)
    .leftJoin(userAccount, eq(userAccount.id, proposal.createdBy))
    .where(and(eq(proposal.tenantId, tenantId), eq(proposal.dealId, dealId)))
    .orderBy(desc(proposal.updatedAt), desc(proposal.id));
  const won = own.wonAt !== null;
  const facts: ProposalDealFacts = {
    ...{ segment: null, sanctionedLoadKw: null, supplyPhase: null, monthlyBill: null },
    ...{ clientName: null, clientPhoneValid: true, siteAddress: own.siteAddress },
    area: own.siteArea === null ? null : { area: own.siteArea, district: own.siteDistrict },
  };
  return {
    items: rows
      .map((stored) => ({
        ...stored,
        fieldSet: fieldSetOf(stored.fieldSet),
        design: proposalDesignOf(stored.design),
      }))
      .map((row) => ({
        id: row.id,
        number: row.number === null ? null : proposalNumberOf(row.number),
        // The version whose price the row shows: the one on the customer's link.
        version: row.versionOnLink,
        standing: proposalStandingOf({
          status: row.status,
          generated: row.latestVersion !== null,
          opened: row.openedAt !== null,
          changeAsked: row.answer === 'negotiate',
          won,
        }),
        // Done and default both count: the templates only tell those two apart (`draftProgress`).
        progress: draftProgress({
          ...{ fields: row.fieldSet, deal: facts, templates: row.fieldSet },
          design: row.design,
        }),
        capacityKw: row.fieldSet.system.capacityKw,
        payable:
          row.payableMinor === null
            ? null
            : minorUnitsToDecimal(minorUnits(row.payableMinor), money.minorUnitDigits),
        madeBy: memberRefOf(row.createdBy, row.creatorName),
        madeAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        live: liveOnItsLead(row.status, won),
      })),
    canStart: !isClosedState(own.state) && may(rights, 'proposals.create_edit_proposals'),
    canWithdraw: may(rights, 'proposals.send_proposals'),
    sibling: await siblingProposalOf(tx, own),
  };
}

/** A proposal on a link that ANOTHER deal of this customer holds. */
export async function siblingProposalOf(
  tx: DbTransaction,
  of: DealRef,
): Promise<LeadProposals['sibling']> {
  const [other] = await tx
    .select({ dealId: proposal.dealId, proposalId: proposal.id, number: proposal.number })
    .from(proposal)
    .innerJoin(dealRows(), itsDeal(proposal))
    .where(
      and(
        eq(proposal.tenantId, of.tenantId),
        eq(deal.customerId, of.customerId),
        ne(proposal.dealId, of.id),
        inArray(proposal.status, [...PROPOSAL_STATUSES_ON_A_LINK]),
      ),
    )
    .orderBy(desc(proposal.updatedAt), desc(proposal.id))
    .limit(1);
  if (other === undefined) return null;
  return {
    leadId: other.dealId,
    proposalId: other.proposalId,
    number: other.number === null ? null : proposalNumberOf(other.number),
  };
}

/** A proposal that came off the customer's link as its deal closed. */
export interface ProposalTakenOff {
  readonly proposalId: string;
  readonly number: string | null;
}

/**
 * The deal is closed: each of its proposals that a link served reads withdrawn — its link then shows
 * the no-longer-active page with a person to call. A draft stays a draft: no link was minted for it.
 * Answers which came off, for the host's own history. The caller holds the deal's lock.
 */
export async function withdrawOfClosedDeal(
  tx: DbTransaction,
  closed: Pick<DealRef, 'tenantId' | 'id'>,
): Promise<readonly ProposalTakenOff[]> {
  const live = await tx
    .select({ id: proposal.id, number: proposal.number, status: proposal.status })
    .from(proposal)
    .where(
      and(
        eq(proposal.tenantId, closed.tenantId),
        eq(proposal.dealId, closed.id),
        inArray(proposal.status, [...PROPOSAL_STATUSES_ON_A_LINK]),
      ),
    );
  for (const one of live) {
    await tx
      .update(proposal)
      .set({ status: statusWhenLeadCloses(one.status) })
      .where(and(eq(proposal.tenantId, closed.tenantId), eq(proposal.id, one.id)));
  }
  return live.map(({ id, number }) => ({
    proposalId: id,
    number: number === null ? null : proposalNumberOf(number),
  }));
}
