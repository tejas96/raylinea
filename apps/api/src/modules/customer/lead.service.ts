import { Inject, Injectable } from '@nestjs/common';
import {
  type CreateHeaders,
  type Lead,
  type LeadChange,
  type LeadMove,
  leadContract,
  type NewLead,
} from '@raylinea/contracts';
import type { Actor } from '../../common/auth/actor';
import { CreationReplies, creationKeyOf } from '../../common/creation-key';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { nextVersion, refuseStale } from '../../common/db/versions';
import { type Sight, sightOf } from '../../common/deal/lead-sight.repository';
import { refuse } from '../../common/errors/refuse';
import { endLeadTask } from '../task/task.public';
import { changeFacts } from './lead.changes';
import { LeadCompanies } from './lead.company';
import { LeadCreation } from './lead.creation';
import { moveTo } from './lead.moves';
import { noteLead } from './lead.notes';
import { changeLead, type LeadRow, lockLead, sentBefore } from './lead.repository';
import { LeadWriter } from './lead.writer';
import { lockRow } from './lead-set-up.repository';
import { refuseUnknownChoice } from './lead-set-up.rules';

/** What a person does with a lead: add it, know more of it, move it, take it away. */
@Injectable()
export class LeadService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(LeadCompanies) private readonly companies: LeadCompanies,
    @Inject(LeadCreation) private readonly creation: LeadCreation,
    @Inject(LeadWriter) private readonly writer: LeadWriter,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
  ) {}

  create(actor: Actor, sent: NewLead, headers: CreateHeaders): Promise<Lead> {
    const route = leadContract.create;
    const key = creationKeyOf(headers, actor.memberId, route, sent);
    return this.db.write(actor.companyId, async (tx) => {
      const sight = await sightOf(tx, actor);
      const before = key === null ? null : await sentBefore(tx, actor.companyId, key);
      const row =
        before === null
          ? await this.creation.add(tx, actor, sight, sent, key)
          : this.replies.rowOf(before, route, actor.companyId);
      return this.writer.byId(tx, actor, row.id, sight);
    });
  }

  change(actor: Actor, id: string, { version, ...sent }: LeadChange): Promise<Lead> {
    return this.act(actor, id, async (tx, row) => {
      await refuseStale(tx, actor.companyId, row, version);
      await changeFacts(tx, actor, await this.companies.of(tx, actor), row, sent);
    });
  }

  move(actor: Actor, id: string, { stageId, lostReason, lostNote }: LeadMove): Promise<Lead> {
    return this.act(actor, id, async (tx, row) => {
      const stage = await lockRow(tx, 'stage', actor.companyId, stageId);
      if (stage.meaning === 'lost') {
        if (lostReason === undefined) refuse('NEEDS_REASON', 'Say why this sale did not come.');
        await refuseUnknownChoice(tx, actor.companyId, 'lostReason', lostReason);
      }
      await moveTo(tx, actor, row, stage, { lostReason, lostNote });
    });
  }

  /** The same person asks once more: no second lead, and the work on the first one is due again. */
  askAgain(actor: Actor, id: string, note: string | null): Promise<Lead> {
    return this.act(actor, id, async (tx, row) => {
      await this.creation.askAgain(tx, actor, row, note);
    });
  }

  /** Off all lists. Nothing is lost: whoever may delete brings it back. */
  async remove(actor: Actor, id: string): Promise<void> {
    await this.db.write(actor.companyId, async (tx) => {
      const row = await lockLead(tx, await sightOf(tx, actor), id);
      await endLeadTask(tx, actor, id, 'followUp', 'dropped');
      await endLeadTask(tx, actor, id, 'visit', 'dropped');
      await changeLead(tx, actor.companyId, id, {
        archivedAt: new Date(),
        ...nextVersion(row, actor),
      });
      await noteLead(tx, actor, row, 'lead.deleted', { facts: { ownerId: row.ownerId } });
    });
  }

  restore(actor: Actor, id: string): Promise<Lead> {
    return this.db.write(actor.companyId, async (tx) => {
      const sight = await sightOf(tx, actor);
      const row = await lockLead(tx, sight, id, { isDeleted: true });
      if (row.mergedInto !== null) refuse('SAME_LEAD', 'This lead is part of another one now.');
      await changeLead(tx, actor.companyId, id, { archivedAt: null, ...nextVersion(row, actor) });
      await noteLead(tx, actor, row, 'lead.restored');
      return this.writer.byId(tx, actor, id, sight);
    });
  }

  /** One change of a lead that the actor sees, and the lead after it. */
  act(
    actor: Actor,
    id: string,
    run: (tx: CompanyTx, row: LeadRow, sight: Sight) => Promise<void>,
  ): Promise<Lead> {
    return this.db.write(actor.companyId, async (tx) => {
      const sight = await sightOf(tx, actor);
      await this.companies.of(tx, actor);
      await run(tx, await lockLead(tx, sight, id), sight);
      return this.writer.byId(tx, actor, id, sight);
    });
  }
}
