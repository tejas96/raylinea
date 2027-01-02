import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { EventFacts } from '@raylinea/domain';
import type { EventActor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { rightHolders } from '../../common/db/right-holders';
import type { StoredEvent } from '../../common/db/stored-event';
import { memberNames, nextVersion } from '../../common/db/versions';
import { DealSources } from '../../common/deal/deal-sources';
import { type NoticeRule, NoticeRules } from '../../common/notices/notice-rules';
import { OpenWork } from '../../common/work/open-work';
import { MarketPackService } from '../market/market.public';
import { passAllLeadTasks, type TaskKindRule, TaskKinds } from '../task/task.public';
import { noteDate } from './lead.dates';
import { passOn } from './lead.giving';
import { moveBy } from './lead.moves';
import { noteLead } from './lead.notes';
import { changeLead, lockAnyLead } from './lead.repository';
import { followTalk, noteTalk } from './lead.talks';
import { leadFactsOf } from './lead-facts.repository';
import { countOwn, lockDesigned, lockOwn, ownerOfCustomer } from './lead-people.repository';
import { dropTalk, insertTalk, lastVisitBy } from './talk.repository';

const TIME = 'HH:mm'.length;
const idOf = (fact: EventFacts[string] | undefined) => (typeof fact === 'string' ? fact : null);
const ownerOf = async ({ facts }: StoredEvent) => [idOf(facts.ownerId)];
const assigneeOf = async ({ facts }: StoredEvent) => [idOf(facts.assigneeId)];

/** Everything that ties leads to the rest: the bell, the line of a sale, the to-dos, a person who leaves. */
@Injectable()
export class LeadLinks implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(DealSources) private readonly deals: DealSources,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
    @Inject(OpenWork) private readonly openWork: OpenWork,
    @Inject(TaskKinds) private readonly kinds: TaskKinds,
    @Inject(MarketPackService) private readonly market: MarketPackService,
  ) {}

  onModuleInit(): void {
    this.deals.register({
      name: 'lead',
      read: async (tx, self, deals) =>
        leadFactsOf(tx, self, deals, await this.market.packFor(self)),
    });
    for (const rule of RULES) this.notices.register(rule);
    this.openWork.register({ name: 'lead', count: countOwn, handOver });
    this.kinds.register(followUps);
    this.kinds.register(visits);
  }
}

const RULES: readonly NoticeRule[] = [
  {
    name: 'lead.given',
    kind: 'lead.given',
    types: ['lead.created', 'lead.given'],
    // Many at once are told of once, and so is work that was handed over as a whole.
    to: async ({ type, facts }) =>
      facts.isTogether === true ||
      facts.isHandedOver === true ||
      (type === 'lead.created' && facts.isGiven !== true)
        ? []
        : [idOf(facts.ownerId)],
  },
  { name: 'lead.givenMany', kind: 'lead.givenMany', types: ['lead.givenMany'], to: ownerOf },
  {
    name: 'lead.designGiven',
    kind: 'lead.designGiven',
    types: ['lead.designGiven'],
    to: async ({ facts }) => [idOf(facts.designerId)],
  },
  { name: 'lead.askedAgain', kind: 'lead.askedAgain', types: ['lead.askedAgain'], to: ownerOf },
  {
    name: 'lead.followUpDue',
    kind: 'lead.followUpDue',
    types: ['lead.followUpDue'],
    to: assigneeOf,
  },
  { name: 'lead.visitDue', kind: 'lead.visitDue', types: ['lead.visitDue'], to: assigneeOf },
  {
    name: 'lead.unanswered',
    kind: 'lead.unanswered',
    types: ['lead.unanswered'],
    to: async (event, tx) => [
      idOf(event.facts.ownerId),
      ...(await rightHolders(tx, event.tenantId, 'lead.assign')),
    ],
  },
  {
    name: 'lead.clearingSoon',
    kind: 'lead.clearingSoon',
    types: ['lead.clearingSoon'],
    to: ({ tenantId }, tx) => rightHolders(tx, tenantId, 'lead.delete'),
  },
  {
    name: 'customer.paperReceived',
    kind: 'customer.paperReceived',
    types: ['customer.paperReceived'],
    to: async ({ tenantId, customerId }, tx) =>
      customerId === null ? [] : [await ownerOfCustomer(tx, tenantId, customerId)],
  },
  {
    name: 'customer.dataDue',
    kind: 'customer.dataDue',
    types: ['customer.dataDue'],
    to: ({ tenantId }, tx) => rightHolders(tx, tenantId, 'lead.delete'),
  },
];

/** A person who goes leaves no lead behind: open ones to the next, and nobody waits for their drawing. */
async function handOver(
  tx: CompanyTx,
  actor: EventActor,
  fromId: string,
  toId: string,
): Promise<number> {
  const { companyId } = actor;
  const own = await lockOwn(tx, companyId, fromId);
  await passOn(tx, actor, own, toId, { isHandedOver: true });
  await passAllLeadTasks(tx, actor, fromId, toId);
  const designer = (await memberNames(tx, companyId, [fromId])).get(fromId) ?? null;
  for (const row of await lockDesigned(tx, companyId, fromId)) {
    await changeLead(tx, companyId, row.id, { designerId: null, ...nextVersion(row, actor) });
    await noteLead(tx, actor, row, 'lead.designGiven', {
      changes: { designer: { from: designer, to: null } },
      facts: { isHandedOver: true },
    });
  }
  return own.length;
}

/** The next word with a customer, when it is ticked, moved or due on the page of to-dos. */
const followUps: TaskKindRule = {
  name: 'followUp',
  tell: async (tx, actor, row, type) => {
    const lead = row.leadId === null ? null : await lockAnyLead(tx, row.tenantId, row.leadId);
    if (lead === null) return false;
    switch (type) {
      case 'task.done':
        await noteLead(tx, actor, lead, 'lead.followUpDone');
        return true;
      case 'task.changed':
      case 'task.moved':
      case 'task.reopened':
        await noteDate(tx, actor, lead, row);
        return true;
      case 'task.deleted':
        await noteLead(tx, actor, lead, 'lead.followUpDropped');
        return true;
      case 'task.due':
        await noteLead(tx, actor, lead, 'lead.followUpDue', {
          facts: { assigneeId: row.assigneeId, text: row.note },
        });
        return true;
      default:
        return false;
    }
  },
};

/** A visit: ticked off, it is a word with the customer and takes the lead on. */
const visits: TaskKindRule = {
  name: 'visit',
  tell: async (tx, actor, row, type) => {
    const lead = row.leadId === null ? null : await lockAnyLead(tx, row.tenantId, row.leadId);
    if (lead === null) return false;
    switch (type) {
      case 'task.done': {
        const now = new Date();
        const talk = await insertTalk(tx, {
          tenantId: lead.tenantId,
          customerId: lead.customerId,
          leadId: lead.id,
          kind: 'visit',
          result: 'done',
          at: now,
          doneBy: actor.memberId,
          createdAt: now,
        });
        await noteTalk(tx, actor, talk, 'talk.visited');
        await followTalk(tx, actor, lead, talk);
        return true;
      }
      case 'task.reopened': {
        const talk = await lastVisitBy(tx, lead, actor.memberId);
        if (talk !== null) await dropTalk(tx, talk);
        await noteDate(tx, actor, lead, row);
        return true;
      }
      case 'task.changed':
      case 'task.moved':
        await noteDate(tx, actor, lead, row);
        await moveBy(tx, actor, lead, 'surveyPlanned');
        return true;
      case 'task.deleted':
        await noteLead(tx, actor, lead, 'lead.visitDropped');
        return true;
      case 'task.due':
        await noteLead(tx, actor, lead, 'lead.visitDue', {
          facts: {
            assigneeId: row.assigneeId,
            day: row.dueOn,
            time: row.dueTime?.slice(0, TIME) ?? null,
          },
        });
        return true;
      default:
        return false;
    }
  },
};
