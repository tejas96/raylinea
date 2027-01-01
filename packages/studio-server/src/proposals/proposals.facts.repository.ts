import { type DbTransaction, proposal, userAccount } from '@raylinea/db/studio';
import {
  type FormatPack,
  isClosedState,
  type LeadLifecycleState,
  type LeadStage,
  minorUnits,
  type ProposalDealFacts,
  phoneDigitsMismatch,
  type UiLanguage,
} from '@raylinea/domain';
import { fieldSetOf, proposalDesignOf } from '@raylinea/domain/server';
import { type Reader } from '@raylinea/server/auth/reader';
import { memberNameOf } from '@raylinea/server/db/members.repository';
import { and, eq } from 'drizzle-orm';
import { dealInReach, dealOfCompany, dealRows, itsDeal } from '../deal/deal.public';
import type { DocumentStands } from './internal/assemble';
import { housePicturedOf } from './proposals.house.repository';

/*
 * What a proposal reads of itself, its deal and its company, each on the CALLER's
 * transaction and each naming its tenant. A proposal is visible exactly where its deal is
 * (`F2.M02.lead-visibility`): a proposal on a lead outside the reader's scope answers as absent.
 */

const proposalColumns = {
  id: proposal.id,
  dealId: proposal.dealId,
  number: proposal.number,
  status: proposal.status,
  quickMode: proposal.quickMode,
  revision: proposal.revision,
  fieldSet: proposal.fieldSet,
  design: proposal.design,
  designVersionId: proposal.designVersionId,
  houseCover: proposal.houseCover,
  house3d: proposal.house3d,
  payableMinor: proposal.payableMinor,
  latestVersion: proposal.latestVersion,
  sharedVersion: proposal.sharedVersion,
  sharedAt: proposal.sharedAt,
  openedAt: proposal.openedAt,
  answer: proposal.answer,
  answeredAt: proposal.answeredAt,
  countedAt: proposal.countedAt,
  createdAt: proposal.createdAt,
  createdBy: proposal.createdBy,
  updatedAt: proposal.updatedAt,
};

export type ProposalRecord = NonNullable<Awaited<ReturnType<typeof proposalInScope>>>;

/**
 * The proposal, when its deal is in this company and the reader's scope; `null` otherwise — another
 * company's and one out of scope answer alike, as 404. `locked` holds the row for the rest of the
 * transaction: taken AFTER the deal's lock, as every proposal write takes them.
 */
export async function proposalInScope(
  tx: DbTransaction,
  reader: Reader,
  proposalId: string,
  locked = false,
) {
  const query = tx
    .select(proposalColumns)
    .from(proposal)
    .innerJoin(dealRows(), itsDeal(proposal))
    .where(
      and(
        eq(proposal.tenantId, reader.tenantId),
        eq(proposal.id, proposalId),
        dealInReach(reader.scope, reader.actorId),
      ),
    );
  const [found] = await (locked ? query.for('update', { of: proposal }) : query);
  if (found === undefined) return null;
  return {
    ...found,
    fieldSet: fieldSetOf(found.fieldSet),
    design: proposalDesignOf(found.design),
    /** What the design's version keeps of its house. */
    pictured:
      found.designVersionId === null
        ? { house: null, sun: null, house3d: null }
        : await housePicturedOf(tx, reader.tenantId, found.designVersionId),
  };
}

/**
 * What a document of this proposal is drawn from now: its house is on the cover until a person picked another picture,
 * and the customer may turn it until a person says no.
 */
export const drawnFrom = ({
  fieldSet: fields,
  design,
  pictured: { house, sun, house3d },
  houseCover,
  house3d: shown,
}: Pick<
  ProposalRecord,
  'fieldSet' | 'design' | 'pictured' | 'houseCover' | 'house3d'
>): DocumentStands => ({
  ...{ fields, design, sun },
  house: house && { ...house, onCover: houseCover },
  house3d: house3d && { ...house3d, shown },
});

/** The deal a proposal hangs on, by the proposal's id — what an act locks before it reads the proposal. */
export async function dealIdOfProposal(
  tx: DbTransaction,
  tenantId: string,
  proposalId: string,
): Promise<string | null> {
  const [row] = await tx
    .select({ dealId: proposal.dealId })
    .from(proposal)
    .where(and(eq(proposal.tenantId, tenantId), eq(proposal.id, proposalId)));
  return row?.dealId ?? null;
}

/** A proposal's deal and customer as the proposal reads them — never copied into the draft. */
export interface DealRecord {
  readonly dealId: string;
  readonly customerId: string;
  readonly stage: LeadStage;
  readonly state: LeadLifecycleState | null;
  /** Lost, disqualified or junk. */
  readonly closed: boolean;
  /** When it was won; `null` until then. */
  readonly wonAt: Date | null;
  readonly owner: { readonly userId: string; readonly name: string } | null;
  readonly city: string | null;
  readonly customerPhoneE164: string | null;
  /** False when the customer is do-not-call or a wrong number: no dial offer anywhere. */
  readonly canDial: boolean;
  readonly preferredLanguage: UiLanguage | null;
  readonly deal: ProposalDealFacts;
}

export async function dealOf(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
  formats: FormatPack,
): Promise<DealRecord> {
  const row = await dealOfCompany(tx, tenantId, dealId);
  if (row === null) throw new Error(`proposal names lead ${dealId} its company lacks`);
  const { ownerUserId: ownerId } = row;
  const [owner] =
    ownerId === null
      ? []
      : await tx
          .select({ userId: userAccount.id, name: memberNameOf(userAccount) })
          .from(userAccount)
          .where(eq(userAccount.id, ownerId));
  return {
    dealId,
    customerId: row.customerId,
    stage: row.stage,
    state: row.state,
    closed: isClosedState(row.state),
    wonAt: row.wonAt,
    owner: ownerId === null ? null : { userId: ownerId, name: owner?.name ?? '' },
    city: row.city,
    customerPhoneE164: row.customerPhoneE164,
    canDial: row.canDial,
    preferredLanguage: row.preferredLanguage,
    deal: {
      segment: row.segment,
      area: row.siteArea === null ? null : { area: row.siteArea, district: row.siteDistrict },
      siteAddress: row.siteAddress,
      sanctionedLoadKw: row.sanctionedLoadKw,
      supplyPhase: row.supplyPhase,
      monthlyBill: row.monthlyBillMinor === null ? null : minorUnits(row.monthlyBillMinor),
      clientName: row.customerName,
      clientPhoneValid:
        row.customerPhoneE164 !== null &&
        phoneDigitsMismatch(formats, row.customerPhoneE164) === null,
    },
  };
}
