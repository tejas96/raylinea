import type { StartProposal } from '@raylinea/contracts';
import { type DbTransaction, proposal, userAccount } from '@raylinea/db/studio';
import type {
  DealSegment,
  MinorUnits,
  ProposalActRefusal,
  ProposalDesign,
  ProposalFieldSet,
  UiLanguage,
} from '@raylinea/domain';
import { partsWithoutDesign, sameContent } from '@raylinea/domain';
import {
  designCostOf,
  fieldSetEnvelopeOf,
  minorUnitsToDecimal,
  proposalDesignEnvelopeOf,
} from '@raylinea/domain/server';
import { memberAct, recordAuditEntry } from '@raylinea/server/audit';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import type { CreationKey } from '@raylinea/server/creation-key';
import { memberNameOf } from '@raylinea/server/db/members.repository';
import { type TenantMoney } from '@raylinea/server/wire-parts';
import { and, eq, isNull } from 'drizzle-orm';
import { deal, dealOfCompany, dealRows, itsDeal } from '../deal/deal.public';
import { proposalInScope } from './proposals.facts.repository';

/*
 * The pieces of a draft's writes, each run inside the write's own transaction after
 * its deal is held: what a start finds and inserts, what a commit records, and what a reader who
 * lost the deal is told.
 */

export type StartOutcome =
  | { readonly outcome: 'created' | 'resumed' | 'replayed'; readonly proposalId: string }
  | { readonly outcome: 'key-reused' }
  | { readonly outcome: 'not-found' | 'copy-not-found' }
  | { readonly outcome: 'refused'; readonly refusal: ProposalActRefusal };

export type CommitOutcome =
  | { readonly outcome: 'saved' | 'unchanged' | 'not-found' }
  | { readonly outcome: 'stale'; readonly revision: number }
  | {
      readonly outcome: 'deal-moved';
      readonly revision: number;
      readonly movedTo: { readonly userId: string; readonly name: string } | null;
    };

/**
 * A copy's field set: every step as its source holds it, components included — but not
 * what the energy source answered for the other site, nor the month figures typed for it. A copy is of
 * another house, so it stands on no design: that one's parts are a person's own pick here, and what its BOM
 * cost to buy is no cost of this one.
 */
export function copied(source: ProposalFieldSet, design: ProposalDesign | null): ProposalFieldSet {
  const { ourCost } = source.system;
  const bomCost = design && designCostOf(design);
  return {
    ...source,
    system: { ...source.system, ourCost: ourCost === bomCost ? null : ourCost },
    components: partsWithoutDesign(source.components),
    performance: {
      ...source.performance,
      yieldPerKwp: null,
      source: null,
      grain: null,
      editedMonthlyKwh: null,
      editedAtCapacityKw: null,
    },
  };
}

/** A retry of the same start: the draft an earlier send with this key made. */
export async function startedWith(
  tx: DbTransaction,
  tenantId: string,
  key: CreationKey,
): Promise<StartOutcome | null> {
  const [made] = await tx
    .select({ id: proposal.id, fingerprint: proposal.creationFingerprint })
    .from(proposal)
    .where(and(eq(proposal.tenantId, tenantId), eq(proposal.creationKey, key.key)));
  if (made === undefined) return null;
  return made.fingerprint === key.fingerprint
    ? { outcome: 'replayed', proposalId: made.id }
    : { outcome: 'key-reused' };
}

/**
 * The deal is out of the reader's reach: a person who worked on this draft is told who
 * holds the deal now, and the draft stays with the deal; anyone else reads no such proposal.
 */
export async function movedAway(
  tx: DbTransaction,
  reader: Reader,
  proposalId: string,
): Promise<CommitOutcome> {
  const [own] = await tx
    .select({
      revision: proposal.revision,
      createdBy: proposal.createdBy,
      updatedBy: proposal.updatedBy,
      ownerId: deal.ownerUserId,
      ownerName: memberNameOf(userAccount),
    })
    .from(proposal)
    .innerJoin(dealRows(), itsDeal(proposal))
    .leftJoin(userAccount, eq(userAccount.id, deal.ownerUserId))
    .where(and(eq(proposal.tenantId, reader.tenantId), eq(proposal.id, proposalId)));
  const worked =
    own !== undefined && (own.createdBy === reader.actorId || own.updatedBy === reader.actorId);
  if (!worked) return { outcome: 'not-found' };
  return {
    outcome: 'deal-moved',
    revision: own.revision,
    movedTo: own.ownerId === null ? null : { userId: own.ownerId, name: own.ownerName ?? '' },
  };
}

/** The deal's one draft that was never generated, if it holds one. */
export async function openDraftOf(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<string | null> {
  const [open] = await tx
    .select({ id: proposal.id })
    .from(proposal)
    .where(
      and(
        eq(proposal.tenantId, tenantId),
        eq(proposal.dealId, dealId),
        eq(proposal.status, 'draft'),
        isNull(proposal.latestVersion),
      ),
    );
  return open?.id ?? null;
}

/**
 * What a new draft is seeded for: the deal's segment, which picks its incentive default, and its
 * customer's language, which the document is written in — so the company's unsaved
 * terms and phases are filled in the words the customer will read.
 */
export interface DraftSeedFacts {
  readonly segment: DealSegment | null;
  readonly preferredLanguage: UiLanguage | null;
}

export async function seedFactsOf(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<DraftSeedFacts> {
  const on = await dealOfCompany(tx, tenantId, dealId);
  return { segment: on?.segment ?? null, preferredLanguage: on?.preferredLanguage ?? null };
}

/**
 * What this start begins from: the templates' fill for the deal's segment, or — for a copy — every
 * step of the proposal it names, in the mode that one was built in. `null`
 * when the reader cannot see the proposal to copy.
 */
export async function beginOf(
  tx: DbTransaction,
  reader: Reader,
  dealId: string,
  body: StartProposal,
  seed: (facts: DraftSeedFacts) => Promise<ProposalFieldSet>,
): Promise<DraftStart | null> {
  if (body.copyOf === null) {
    return {
      quickMode: body.quickMode,
      fieldSet: await seed(await seedFactsOf(tx, reader.tenantId, dealId)),
      duplicatedFrom: null,
    };
  }
  const source = await proposalInScope(tx, reader, body.copyOf);
  if (source === null) return null;
  return {
    quickMode: source.quickMode,
    fieldSet: copied(source.fieldSet, source.design),
    duplicatedFrom: source.id,
    houseCover: source.houseCover,
    house3d: source.house3d,
  };
}

/** What a new draft starts with: the templates' fill, or its source's steps. */
export interface DraftStart {
  readonly quickMode: boolean;
  readonly fieldSet: ProposalFieldSet;
  readonly duplicatedFrom: string | null;
  /** A copy keeps the pick of a cover with the picture that was picked; absent: nobody picked one yet. */
  readonly houseCover?: boolean;
  /** A copy keeps it off where a person switched it off. */
  readonly house3d?: boolean;
  /** What it comes to at the start; absent where no price is known yet. */
  readonly payable?: MinorUnits | null;
  /** The design it is made from, and the version of it; absent for one that is made with none. */
  readonly from?: { readonly design: ProposalDesign; readonly versionId: string };
}

export async function insertDraft(
  tx: DbTransaction,
  on: { readonly tenantId: string; readonly dealId: string },
  { from, payable = null, ...begin }: DraftStart,
  key: CreationKey | null,
  act: Act,
): Promise<string> {
  const now = new Date(act.now);
  const [made] = await tx
    .insert(proposal)
    .values({
      ...on,
      ...begin,
      fieldSet: fieldSetEnvelopeOf(begin.fieldSet),
      ...(from && {
        designVersionId: from.versionId,
        design: proposalDesignEnvelopeOf(from.design),
      }),
      payableMinor: payable,
      status: 'draft',
      revision: 0,
      createdAt: now,
      createdBy: act.actorUserId,
      updatedAt: now,
      updatedBy: act.actorUserId,
      creationKey: key?.key,
      creationFingerprint: key?.fingerprint,
    })
    .returning({ id: proposal.id });
  if (made === undefined) throw new Error('the proposal insert returned no row');
  return made.id;
}

type Discount = ProposalFieldSet['system']['discount'];

/** A discount typed or changed at step 3 is on the record with its amount. */
export async function recordDiscount(
  tx: DbTransaction,
  on: { readonly tenantId: string; readonly proposalId: string },
  typed: { readonly before: Discount; readonly after: Discount },
  discount: MinorUnits | null,
  money: TenantMoney,
  act: Act,
): Promise<void> {
  if (typed.after === null || discount === null || sameContent(typed.before, typed.after)) return;
  await recordAuditEntry(tx, {
    ...memberAct(
      'proposals.discount_applied',
      on.tenantId,
      { kind: 'proposal', ref: on.proposalId },
      act,
    ),
    changePayload: {
      version: null,
      amount: minorUnitsToDecimal(discount, money.minorUnitDigits),
      currencyCode: money.currencyCode,
    },
  });
}
