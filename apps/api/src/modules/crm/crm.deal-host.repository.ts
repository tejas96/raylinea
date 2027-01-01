import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { type DbTransaction, project, task } from '@raylinea/db';
import { isClosed, may, type NotificationType, PROPOSAL_TASK_PROVENANCES } from '@raylinea/domain';
import {
  customerLinkNotice,
  designReturnedNotice,
  designSignAskedNotice,
  proposalDocumentFailedNotice,
  type Translator,
} from '@raylinea/i18n';
import {
  attachDealHost,
  type DealHost,
  type HeldDeal,
  type NoticeFacts,
  type ReadyNotice,
} from '@raylinea/studio-server/deal';
import { and, eq, inArray } from 'drizzle-orm';
import { QuietHoursService } from '../company-settings/company-settings.public';
import {
  type NoticeWords,
  NotificationPushService,
  recipientsFor,
  recordNotificationsOnceTo,
  renderedInEveryLanguage,
} from '../notification/notification.public';
import { answered, asked, callAsked, DealNotice, opened } from './crm.deal-customer.repository';
import { generated, linkChanged, sent, takenBack } from './crm.deal-news.repository';
import { dealTables } from './crm.deal-rows.repository';
import { applyLeadEdit } from './crm.edits.repository';
import { openTasksOf } from './crm.lead-detail.repository';
import { type LockedLead, lockLeadInScope, lockLeadOfCompany } from './crm.lead-lock.repository';
import { leadWorkedOn } from './crm.timeline.repository';

/**
 * The CRM behind the studio's door: a deal is a lead here. It puts itself there when the server
 * starts, and nothing of the studio side names this class or a table it writes.
 */
@Injectable()
export class CrmDealHost implements DealHost, OnModuleInit {
  readonly tables = dealTables;
  readonly generated = generated;
  readonly sent = sent;
  readonly takenBack = takenBack;
  readonly linkChanged = linkChanged;
  readonly opened = opened;
  readonly answered = answered;
  readonly asked = asked;
  readonly callAsked = callAsked;

  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(QuietHoursService) private readonly quiet: QuietHoursService,
    @Inject(NotificationPushService) private readonly push: NotificationPushService,
  ) {}

  onModuleInit(): void {
    attachDealHost(this);
  }

  /** *New proposal* saves a lead first. */
  startsFromList: DealHost['startsFromList'] = (rights) => may(rights, 'crm.add_edit_leads');

  hold: DealHost['hold'] = async (tx, reader, dealId) =>
    heldOf(await lockLeadInScope(tx, reader, dealId));

  holdOfCompany: DealHost['holdOfCompany'] = async (tx, tenantId, dealId) =>
    heldOf(await lockLeadOfCompany(tx, tenantId, dealId));

  wonOf: DealHost['wonOf'] = async (tx, tenantId, dealId) => {
    const { id, number, proposalVersionId } = project;
    const [won] = await tx
      .select({ project: { id, number }, proposalVersionId })
      .from(project)
      .where(and(eq(project.tenantId, tenantId), eq(project.leadId, dealId)));
    return won ?? null;
  };

  followUpOf: DealHost['followUpOf'] = async (tx, tenantId, dealId) => {
    const ofProposals: readonly string[] = PROPOSAL_TASK_PROVENANCES;
    const open = await openTasksOf(tx, tenantId, dealId);
    return open.find(({ provenance }) => ofProposals.includes(provenance)) ?? null;
  };

  openAsks: DealHost['openAsks'] = async (tx, tenantId, askIds) => {
    if (askIds.length === 0) return new Set();
    const open = await tx
      .select({ id: task.id })
      .from(task)
      .where(
        and(eq(task.tenantId, tenantId), inArray(task.id, [...askIds]), eq(task.status, 'open')),
      );
    return new Set(open.map(({ id }) => id));
  };

  save: DealHost['save'] = async (tx, reader, dealId, edit, money, by) => {
    await applyLeadEdit(tx, reader, dealId, edit, by.capturedAt, money, by);
  };

  workedOn: DealHost['workedOn'] = (tx, { tenantId, customerId, id }) =>
    leadWorkedOn(tx, tenantId, customerId, id);

  designWaits: DealHost['designWaits'] = (tx, { tenantId, designId, why }, toUserId, notice, at) =>
    tellOnce(
      tx,
      {
        ...{ tenantId, subjectKind: 'design', subjectRef: designId },
        type: why === 'sign_asked' ? 'signoff_requested' : 'design_returned',
      },
      { ownerUserId: null, assigneeUserId: toUserId },
      notice,
      at,
    );

  /** The lead's owner reads their own lead's proposal; the fallback is the company's owners. */
  paperFailed: DealHost['paperFailed'] = async (tx, deal, proposalId, notice, at) => {
    const { tenantId, ownerUserId } = deal;
    await tellOnce(
      tx,
      { tenantId, subjectKind: 'proposal', subjectRef: proposalId, type: 'system' },
      { ownerUserId, assigneeUserId: null },
      notice,
      at,
    );
  };

  async readyNotice(tenantId: string, facts: NoticeFacts): Promise<ReadyNotice> {
    return new DealNotice(
      await renderedInEveryLanguage((translate) => wordsOf(translate, facts)),
      await this.quiet.of(tenantId),
    );
  }

  sendAfterSave: DealHost['sendAfterSave'] = (tenantId, send, at) =>
    this.push.deliverAfterCommit(tenantId, send, at);
}

const heldOf = (locked: LockedLead | null): HeldDeal | null =>
  locked && {
    tenantId: locked.tenantId,
    id: locked.leadId,
    customerId: locked.customerId,
    ownerUserId: locked.lifecycle.ownerId,
    closed: isClosed(locked.lifecycle),
    won: locked.lifecycle.stage === 'won',
    timeZone: locked.timeZone,
  };

/** A notice that is told once while it waits unread: a person who asks again tells nobody again. */
async function tellOnce(
  tx: DbTransaction,
  about: {
    readonly tenantId: string;
    readonly type: NotificationType;
    readonly subjectKind: 'design' | 'proposal';
    readonly subjectRef: string;
  },
  people: { readonly ownerUserId: string | null; readonly assigneeUserId: string | null },
  ready: ReadyNotice,
  at: Date,
): Promise<string[]> {
  const { wordsIn, quietHours } = DealNotice.of(ready);
  const { tenantId, type } = about;
  const to = await recipientsFor(tx, tenantId, type, { ...people, awaits: null }, async () => true);
  return recordNotificationsOnceTo(tx, to, { ...about, emittedAt: at }, wordsIn, quietHours);
}

/** What a notice says, in one language. */
function wordsOf(translate: Translator['t'], facts: NoticeFacts): NoticeWords {
  switch (facts.of) {
    case 'sign_asked':
      return designSignAskedNotice(translate, facts.design, facts);
    case 'design_returned':
      return designReturnedNotice(translate, facts.design, facts);
    case 'paper_failed':
      return proposalDocumentFailedNotice(translate, facts);
    case 'accepted': {
      const { customer: name, number, via } = facts;
      const { linkLabel: label, contactName } = via;
      return customerLinkNotice(translate, {
        ...{ kind: 'accepted', name, number, label, contact: contactName },
      });
    }
    case 'change_asked': {
      const { customer: name, number, words } = facts;
      return customerLinkNotice(translate, { kind: 'change', name, number, words });
    }
    case 'opened':
    case 'declined':
      return customerLinkNotice(translate, {
        ...{ kind: facts.of, name: facts.customer, number: facts.number },
      });
    case 'question':
      return customerLinkNotice(translate, {
        ...{ kind: 'question', name: facts.customer, text: facts.text },
      });
    case 'call':
      return customerLinkNotice(translate, { kind: 'call', name: facts.customer });
  }
}
