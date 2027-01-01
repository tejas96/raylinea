import { Inject, Injectable } from '@nestjs/common';
import type { StartProposal } from '@raylinea/contracts';
import { type DbTransaction, proposal, type TenantPool } from '@raylinea/db/studio';
import {
  type FormatPack,
  type MinorUnits,
  type ProposalDealFacts,
  type ProposalFieldSet,
  sameContent,
} from '@raylinea/domain';
import { fieldSetEnvelopeOf, type Stands } from '@raylinea/domain/server';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import type { CreationKey } from '@raylinea/server/creation-key';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { type TenantMoney } from '@raylinea/server/wire-parts';
import { and, eq } from 'drizzle-orm';
import { type DealEdit, dealHost } from '../deal/deal.public';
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
  dealIdOfProposal,
  dealOf,
  type ProposalRecord,
  proposalInScope,
} from './proposals.facts.repository';

export type { CommitOutcome, StartOutcome } from './proposals.draft-writes.repository';

/** What one commit changes: the steps, the deal's own facts, the Quick switch. */
export interface DraftChange {
  /** The stored field set with this commit's steps laid over it; absent leaves the steps alone. */
  readonly fields?: (stored: ProposalFieldSet) => ProposalFieldSet;
  readonly deal?: DealEdit;
  readonly quickMode?: boolean;
  readonly houseCover?: boolean;
  readonly house3d?: boolean;
}

/** What a commit needs worked out for the row it writes: the server's own figures. */
export interface DraftFigures {
  readonly money: TenantMoney;
  /** The company's market formats: how its customer's number is judged, how its money is scaled. */
  readonly formats: FormatPack;
  /** The payable and the discount of a proposal on its deal, as domain computes them. */
  figuresOf(
    stands: Stands,
    deal: ProposalDealFacts,
  ): { readonly payable: MinorUnits | null; readonly discount: MinorUnits | null };
}

/**
 * A draft's writes on the runtime pool. Every write locks the deal first —
 * the one lock order every deal write takes — then the proposal, so two devices on one draft apply
 * one after the other and the later one is refused on its stale revision, never merged.
 */
@Injectable()
export class ProposalsRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * Starts a proposal on the deal, or opens its draft again: a deal holds one draft that was never
   * generated, and a closed deal none. `seed` fills a new draft from the
   * company's templates; a copy takes every step of the proposal it names.
   */
  start(
    reader: Reader,
    dealId: string,
    body: StartProposal,
    key: CreationKey | null,
    act: Act,
    seed: (facts: DraftSeedFacts) => Promise<ProposalFieldSet>,
  ): Promise<StartOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const held = await dealHost().hold(tx, reader, dealId);
      if (held === null) return { outcome: 'not-found' };
      const replay = key === null ? null : await startedWith(tx, tenantId, key);
      if (replay !== null) return replay;
      if (held.closed) return { outcome: 'refused', refusal: 'lead_closed' };
      const open = await openDraftOf(tx, tenantId, dealId);
      if (open !== null) return { outcome: 'resumed', proposalId: open };
      const begin = await beginOf(tx, reader, dealId, body, seed);
      if (begin === null) return { outcome: 'copy-not-found' };
      const proposalId = await insertDraft(tx, { tenantId, dealId }, begin, key, act);
      // A draft act is work on its deal: a dormant one returns to its stage.
      await dealHost().workedOn(tx, held);
      return { outcome: 'created', proposalId };
    });
  }

  /**
   * One commit: refused on a stale revision; a deal the reader lost since they worked on
   * the draft answers who holds it now. A deal fact typed at a step is saved through the deal's own
   * edit path, each a timeline entry. A commit equal to what is stored writes nothing.
   */
  commit(
    reader: Reader,
    proposalId: string,
    revision: number,
    change: DraftChange,
    capturedAt: Date,
    act: Act,
    figures: DraftFigures,
  ): Promise<CommitOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const dealId = await dealIdOfProposal(tx, tenantId, proposalId);
      if (dealId === null) return { outcome: 'not-found' };
      const held = await dealHost().hold(tx, reader, dealId);
      if (held === null) return movedAway(tx, reader, proposalId);
      const stored = await proposalInScope(tx, reader, proposalId, true);
      if (stored === null) return { outcome: 'not-found' };
      if (stored.revision !== revision) return { outcome: 'stale', revision: stored.revision };
      const { fields, ...choices } = changed(stored, change);
      const dealBefore = await dealOf(tx, tenantId, dealId, figures.formats);
      const dealAfter = await this.dealEdited(tx, reader, dealId, change, capturedAt, act, figures);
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
      await dealHost().workedOn(tx, held);
      return { outcome: 'saved' };
    });
  }

  /** The deal's facts once the commit's own edit of them is saved — through the deal's edit path. */
  private async dealEdited(
    tx: DbTransaction,
    reader: Reader,
    dealId: string,
    change: DraftChange,
    capturedAt: Date,
    act: Act,
    figures: DraftFigures,
  ) {
    if (change.deal !== undefined) {
      const by = { ...act, capturedAt };
      await dealHost().save(tx, reader, dealId, change.deal, figures.money, by);
    }
    return dealOf(tx, reader.tenantId, dealId, figures.formats);
  }

  /** Discards a draft that was never generated; a generated proposal is withdrawn instead. */
  discard(
    reader: Reader,
    proposalId: string,
  ): Promise<'discarded' | 'not-found' | 'already-generated'> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const dealId = await dealIdOfProposal(tx, tenantId, proposalId);
      if (dealId === null || (await dealHost().hold(tx, reader, dealId)) === null) {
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
