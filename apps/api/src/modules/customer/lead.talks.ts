import { Inject, Injectable } from '@nestjs/common';
import { type CreateHeaders, type Lead, leadContract, type NewTalk } from '@raylinea/contracts';
import { type EventType, isReached, isResultOf, type TalkKind } from '@raylinea/domain';
import type { Actor, EventActor } from '../../common/auth/actor';
import { CreationReplies, creationKeyOf } from '../../common/creation-key';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { nextVersion } from '../../common/db/versions';
import { sightOf } from '../../common/deal/lead-sight.repository';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { endLeadTask } from '../task/task.public';
import { nameOfCustomer } from './customer.repository';
import { LeadDates } from './lead.dates';
import { moveBy } from './lead.moves';
import { changeLead, type LeadRow, lockLead } from './lead.repository';
import { LeadService } from './lead.service';
import { addTalk, dropTalk, lockTalk, type TalkRow, talksOf } from './talk.repository';

const EVENTS: Readonly<Record<TalkKind, Extract<EventType, `talk.${string}`>>> = {
  call: 'talk.called',
  visit: 'talk.visited',
  message: 'talk.messaged',
};

/** Calls, visits and messages that a person writes down, and what follows from them for the lead. */
@Injectable()
export class LeadTalks {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(LeadService) private readonly leads: LeadService,
    @Inject(LeadDates) private readonly dates: LeadDates,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
  ) {}

  write(actor: Actor, id: string, sent: NewTalk, headers: CreateHeaders): Promise<Lead> {
    const { kind, result, channel = null, note, next } = sent;
    if (!isResultOf(kind, result)) refuse('RESULT_UNKNOWN', 'This cannot end like that.');
    const route = leadContract.talk;
    const key = creationKeyOf(headers, actor.memberId, route, { id, ...sent });
    return this.leads.act(actor, id, async (tx, row) => {
      const now = new Date();
      const at = sent.at === undefined ? now : new Date(Math.min(Date.parse(sent.at), +now));
      const keyed = await addTalk(
        tx,
        {
          tenantId: actor.companyId,
          customerId: row.customerId,
          leadId: id,
          kind,
          channel: channel ?? (kind === 'call' ? 'call' : null),
          result,
          note: note || null,
          at,
          doneBy: actor.memberId,
          createdAt: now,
        },
        key,
      );
      const talk = this.replies.rowOf(keyed, route, actor.companyId);
      if (keyed.outcome !== 'created') return;
      await noteTalk(tx, actor, talk, EVENTS[kind]);
      const after = await followTalk(tx, actor, row, talk);
      if (next != null) await this.dates.followUp(tx, actor, after, next);
    });
  }

  /** What one wrote down by mistake. What followed from it stays: a person moves the lead back. */
  async remove(actor: Actor, id: string): Promise<void> {
    await this.db.write(actor.companyId, async (tx) => {
      const talk = await lockTalk(tx, actor.companyId, id);
      const mine = foundOne(talk.doneBy === actor.memberId ? [talk] : []);
      const lead = await lockLead(tx, await sightOf(tx, actor), mine.leadId ?? '');
      await dropTalk(tx, mine);
      const left = await talksOf(tx, actor.companyId, lead.id);
      await changeLead(tx, actor.companyId, lead.id, {
        triedAt: left[0]?.at ?? null,
        reachedAt: left.find(({ result }) => isReached(result))?.at ?? null,
        lastTalkAt: left.at(-1)?.at ?? null,
        ...nextVersion(lead, actor),
      });
      await noteTalk(tx, actor, mine, 'talk.removed');
    });
  }
}

export async function noteTalk(
  tx: CompanyTx,
  actor: EventActor,
  talk: TalkRow,
  type: Extract<EventType, `talk.${string}`>,
): Promise<void> {
  const { id, tenantId, customerId, leadId, result, channel } = talk;
  await recordEvent(tx, actor, {
    type,
    subject: { id, label: await nameOfCustomer(tx, tenantId, customerId) },
    customerId,
    leadId,
    facts: { result, channel },
  });
}

/** The clock of the first answer stops, the follow-up that it was is done, and the lead goes on. */
export async function followTalk(
  tx: CompanyTx,
  actor: EventActor,
  row: LeadRow,
  { kind, result, at }: TalkRow,
): Promise<LeadRow> {
  const isTalk = isReached(result);
  const changed = await changeLead(tx, actor.companyId, row.id, {
    triedAt: row.triedAt ?? at,
    ...(isTalk && row.reachedAt === null ? { reachedAt: at } : {}),
    ...(row.lastTalkAt === null || row.lastTalkAt < at ? { lastTalkAt: at } : {}),
    ...nextVersion(row, actor),
  });
  if (isTalk) await endLeadTask(tx, actor, row.id, 'followUp', 'done');
  if (kind === 'visit' && isTalk) {
    await endLeadTask(tx, actor, row.id, 'visit', 'done');
    return moveBy(tx, actor, changed, 'surveyDone');
  }
  return isTalk ? moveBy(tx, actor, changed, 'contacted') : changed;
}
