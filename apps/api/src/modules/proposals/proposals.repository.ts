import { Inject, Injectable } from '@nestjs/common';
import type { StartProposal } from '@raylinea/contracts';
import { type DbTransaction, proposal, type TenantPool } from '@raylinea/db';
import {
  type FormatPack,
  isClosed,
  type MinorUnits,
  type ProposalDealFacts,
  type ProposalFieldSet,
  sameContent,
} from '@raylinea/domain';
import { fieldSetEnvelopeOf, type Stands } from '@raylinea/domain/server';
import { and, eq } from 'drizzle-orm';
import type { Act } from '../../common/auth/session-context';
import type { CreationKey } from '../../common/creation-key';
import { TENANT_DB } from '../../common/db/tenant.token';
import {
  applyLeadEdit,
  type LeadFieldEdit,
  type LeadMoney,
  type LeadReader,
  leadWorkedOn,
  lockLeadInScope,
} from '../crm/crm.public';
import {
  beginOf,
  type CommitOutcome,
  type DraftSeedFacts,
  insertDraft,
  movedAway,
  openDraftOf,
  recordDiscount,
  type StartOutcome,
  startedWith,
} from './proposals.draft-writes.repository';
import {
  dealOf,
  leadIdOfProposal,
  type ProposalRecord,
  proposalInScope,
} from './proposals.facts.repository';

export type { CommitOutcome, StartOutcome } from './proposals.draft-writes.repository';

/** What one commit changes: the steps, the lead's own facts, the Quick switch. */
export interface DraftChange {
  /** The stored field set with this commit's steps laid over it; absent leaves the steps alone. */
  readonly fields?: (stored: ProposalFieldSet) => ProposalFieldSet;
  readonly deal?: LeadFieldEdit;
  readonly quickMode?: boolean;
  readonly houseCover?: boolean;
  readonly house3d?: boolean;
}

/** What a commit needs worked out for the row it writes: the server's own figures. */
export interface DraftFigures {
  readonly money: LeadMoney;
  /** The company's market formats: how its customer's number is judged, how its money is scaled. */
  readonly formats: FormatPack;
  /** The payable and the discount of a proposal on its lead, as domain computes them. */
  figuresOf(
    stands: Stands,
    deal: ProposalDealFacts,
  ): { readonly payable: MinorUnits | null; readonly discount: MinorUnits | null };
}

/**
 * A draft's writes on the runtime pool. Every write locks the lead first —
 * the one lock order every lead write takes — then the proposal, so two devices on one draft apply
 * one after the other and the later one is refused on its stale revision, never merged.
 */
@Injectable()
export class ProposalsRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * Starts a proposal on the lead, or opens its draft again: a lead holds one draft that was never
   * generated, and a closed lead none. `seed` fills a new draft from the
   * company's templates; a copy takes every step of the proposal it names.
   */
  start(
    reader: LeadReader,
    leadId: string,
    body: StartProposal,
    key: CreationKey | null,
    act: Act,
    seed: (facts: DraftSeedFacts) => Promise<ProposalFieldSet>,
  ): Promise<StartOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const locked = await lockLeadInScope(tx, reader, leadId);
      if (locked === null) return { outcome: 'not-found' };
      const replay = key === null ? null : await startedWith(tx, tenantId, key);
      if (replay !== null) return replay;
      if (isClosed(locked.lifecycle)) return { outcome: 'refused', refusal: 'lead_closed' };
      const open = await openDraftOf(tx, tenantId, leadId);
      if (open !== null) return { outcome: 'resumed', proposalId: open };
      const begin = await beginOf(tx, reader, leadId, body, seed);
      if (begin === null) return { outcome: 'copy-not-found' };
      const proposalId = await insertDraft(tx, { tenantId, leadId }, begin, key, act);
      // A draft act is work on its lead: a dormant one returns to its stage.
      await leadWorkedOn(tx, tenantId, locked.customerId, leadId);
      return { outcome: 'created', proposalId };
    });
  }

  /**
   * One commit: refused on a stale revision; a lead the reader lost since they worked on
   * the draft answers who holds it now. A lead fact typed at a step is saved through the lead's own
   * edit path, each a timeline entry. A commit equal to what is stored writes nothing.
   */
  commit(
    reader: LeadReader,
    proposalId: string,
    revision: number,
    change: DraftChange,
    capturedAt: Date,
    act: Act,
    figures: DraftFigures,
  ): Promise<CommitOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const leadId = await leadIdOfProposal(tx, tenantId, proposalId);
      if (leadId === null) return { outcome: 'not-found' };
      const locked = await lockLeadInScope(tx, reader, leadId);
      if (locked === null) return movedAway(tx, reader, proposalId);
      const stored = await proposalInScope(tx, reader, proposalId, true);
      if (stored === null) return { outcome: 'not-found' };
      if (stored.revision !== revision) return { outcome: 'stale', revision: stored.revision };
      const { fields, ...choices } = changed(stored, change);
      const dealBefore = await dealOf(tx, tenantId, leadId, figures.formats);
      const dealAfter = await this.dealEdited(tx, reader, leadId, change, capturedAt, act, figures);
      const same =
        sameContent(fields, stored.fieldSet) &&
        choices.quickMode === stored.quickMode &&
        choices.houseCover === stored.houseCover &&
        choices.house3d === stored.house3d &&
        sameContent(dealAfter.deal, dealBefore.deal);
      if (same) return { outcome: 'unchanged' };
      const { payable, discount } = figures.figuresOf(
        { fields, design: stored.design },
        dealAfter.deal,
      );
      await tx
        .update(proposal)
        .set({
          fieldSet: fieldSetEnvelopeOf(fields),
          ...choices,
          revision: stored.revision + 1,
          payableMinor: payable,
          updatedAt: new Date(act.now),
          updatedBy: act.actorUserId,
        })
        .where(and(eq(proposal.tenantId, tenantId), eq(proposal.id, proposalId)));
      const typed = { before: stored.fieldSet.system.discount, after: fields.system.discount };
      await recordDiscount(tx, { tenantId, proposalId }, typed, discount, figures.money, act);
      await leadWorkedOn(tx, tenantId, locked.customerId, leadId);
      return { outcome: 'saved' };
    });
  }

  /** The lead's facts once the commit's own edit of them is saved — through the lead's edit path. */
  private async dealEdited(
    tx: DbTransaction,
    reader: LeadReader,
    leadId: string,
    change: DraftChange,
    capturedAt: Date,
    act: Act,
    figures: DraftFigures,
  ) {
    if (change.deal !== undefined) {
      await applyLeadEdit(tx, reader, leadId, change.deal, capturedAt, figures.money, act);
    }
    return dealOf(tx, reader.tenantId, leadId, figures.formats);
  }

  /** Discards a draft that was never generated; a generated proposal is withdrawn instead. */
  discard(
    reader: LeadReader,
    proposalId: string,
  ): Promise<'discarded' | 'not-found' | 'already-generated'> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const leadId = await leadIdOfProposal(tx, tenantId, proposalId);
      if (leadId === null || (await lockLeadInScope(tx, reader, leadId)) === null) {
        return 'not-found';
      }
      const stored = await proposalInScope(tx, reader, proposalId, true);
      if (stored === null) return 'not-found';
      if (stored.latestVersion !== null) return 'already-generated';
      await tx
        .delete(proposal)
        .where(and(eq(proposal.tenantId, tenantId), eq(proposal.id, proposalId)));
      return 'discarded';
    });
  }
}

/** What the person's change makes of the draft: its fields, and its choices. */
function changed(
  stored: Pick<ProposalRecord, 'fieldSet' | 'quickMode' | 'houseCover' | 'house3d'>,
  change: DraftChange,
) {
  const fields = change.fields?.(stored.fieldSet) ?? stored.fieldSet;
  // An app of before the house was a cover says no more than the picture that was picked.
  const picked = !sameContent(stored.fieldSet.company.coverPicture, fields.company.coverPicture);
  return {
    fields,
    quickMode: change.quickMode ?? stored.quickMode,
    houseCover: change.houseCover ?? (stored.houseCover && !picked),
    house3d: change.house3d ?? stored.house3d,
  };
}
