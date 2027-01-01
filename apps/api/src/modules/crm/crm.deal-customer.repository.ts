import type { DbTransaction } from '@raylinea/db';
import {
  type NotificationType,
  PROPOSAL_TASK_PROVENANCES,
  type ProposalAnswer,
  type TenantQuietHours,
  type UiLanguage,
  wokenByCustomer,
} from '@raylinea/domain';
import type { CustomerNews, DealHost, DealRef, ReadyNotice } from '@raylinea/studio-server/deal';
import {
  type NoticeWords,
  recipientsFor,
  recordNotificationsTo,
} from '../notification/notification.public';
import { entryOn, lifecycleNow, moveLead } from './crm.deal-news.repository';
import {
  closeTasksRaisedBy,
  moveTaskDue,
  openTaskRaisedBy,
  raiseTask,
} from './crm.raised-tasks.repository';
import {
  type ActivityActorRef,
  type ActivityBody,
  recordActivity,
  recordLeadMoves,
} from './crm.timeline.repository';

/*
 * What the CRM does when it is told of a customer's act on their link: the lead's stage, its tasks,
 * its timeline and the notice — each on the CALLER's transaction, with the lead held, and
 * attributed to the link and its contact, never to a user.
 */

/** The words of a notice per language and the clock its push is held against, made before the write. */
export class DealNotice implements ReadyNotice {
  readonly ready = true;

  constructor(
    readonly wordsIn: (language: UiLanguage) => NoticeWords,
    readonly quietHours: TenantQuietHours,
  ) {}

  static of(ready: ReadyNotice): DealNotice {
    if (ready instanceof DealNotice) return ready;
    throw new Error('this notice was not made ready by the CRM');
  }
}

/** The customer on their link: no account, so the entry's body names the link. */
const CUSTOMER: ActivityActorRef = { kind: 'customer' };

const viaOf = ({ via }: CustomerNews) => ({
  linkLabel: via.linkLabel,
  contactName: via.contactName,
});

export const opened: DealHost['opened'] = async (tx, deal, version, by) => {
  const { deviceClass, ...on } = version;
  await recordActivity(tx, {
    ...entryOn(deal),
    kind: 'proposal_opened',
    body: { ...on, ...viaOf(by), deviceClass },
    actor: CUSTOMER,
    capturedAt: by.at,
  });
  const about = { kind: 'proposal', ref: version.proposalId } as const;
  return notify(tx, deal, 'proposal_opened', about, by);
};

const ANSWER_NOTICE = {
  accept: 'proposal_accepted',
  negotiate: 'negotiation_requested',
  decline: 'proposal_declined',
} as const satisfies Record<ProposalAnswer, NotificationType>;

/** The timeline entry of an answer, with the customer's words where they wrote some. */
function answerEntry(
  { answer, words, ...version }: Parameters<DealHost['answered']>[2],
  by: CustomerNews,
):
  | { kind: 'proposal_accepted'; body: ActivityBody<'proposal_accepted'> }
  | {
      kind: 'proposal_negotiation_requested';
      body: ActivityBody<'proposal_negotiation_requested'>;
    }
  | { kind: 'proposal_declined'; body: ActivityBody<'proposal_declined'> } {
  const on = { ...version, ...viaOf(by) };
  if (answer === 'accept') return { kind: 'proposal_accepted', body: on };
  return answer === 'negotiate'
    ? { kind: 'proposal_negotiation_requested', body: { ...on, words: words ?? '' } }
    : { kind: 'proposal_declined', body: { ...on, reason: words } };
}

/**
 * An answer: the lead moves, and the open proposal follow-up closes with an Accept or a Decline —
 * nobody chases a customer who answered — and the next act is raised, due the same day, on the
 * person the page names. The Confirm won task carries the link's name and its contact, so the
 * confirming call checks it was the right person. A change asked keeps the follow-up open.
 */
export const answered: DealHost['answered'] = async (tx, deal, version, by) => {
  const { tenantId, id: leadId } = deal;
  const { raisesTask } = await moveLead(tx, deal, version.answer, { kind: 'system' }, by.at);
  await recordActivity(tx, {
    ...entryOn(deal),
    ...answerEntry(version, by),
    actor: CUSTOMER,
    capturedAt: by.at,
  });
  if (raisesTask !== null) {
    await closeTasksRaisedBy(tx, tenantId, leadId, PROPOSAL_TASK_PROVENANCES);
    if (by.toUserId !== null) {
      const { linkLabel, contactName } = by.via;
      await raiseTask(tx, {
        tenantId,
        leadId,
        assigneeUserId: by.toUserId,
        kind: 'follow_up',
        provenance: raisesTask,
        dueAt: by.at,
        title: contactName === null ? linkLabel : `${linkLabel} · ${contactName}`,
        raisedBy: null,
        at: by.at,
      });
    }
  }
  const about = { kind: 'proposal', ref: version.proposalId } as const;
  return notify(tx, deal, ANSWER_NOTICE[version.answer], about, by);
};

/** A customer who writes in wakes a snoozed lead, so the call it raises is never hidden. */
async function wakeParked(tx: DbTransaction, deal: DealRef, at: Date): Promise<void> {
  const lifecycle = await lifecycleNow(tx, deal);
  if (lifecycle.state !== 'snoozed') return;
  await recordLeadMoves(tx, entryOn(deal), wokenByCustomer(lifecycle), CUSTOMER, at);
}

/** A question: a call task on the person the page names, a timeline entry and a notice. */
export const asked: DealHost['asked'] = async (tx, deal, question, by) => {
  const askId =
    by.toUserId === null
      ? null
      : await raiseTask(tx, {
          tenantId: deal.tenantId,
          leadId: deal.id,
          assigneeUserId: by.toUserId,
          kind: 'call',
          provenance: 'customer_question',
          dueAt: question.dueAt,
          raisedBy: null,
          at: by.at,
        });
  await recordActivity(tx, {
    ...entryOn(deal),
    kind: 'customer_question',
    body: { ...viaOf(by), text: question.text },
    actor: CUSTOMER,
    capturedAt: by.at,
  });
  await wakeParked(tx, deal, by.at);
  const about = { kind: 'lead', ref: deal.id } as const;
  return { askId, send: await notify(tx, deal, 'customer_question', about, by) };
};

/** A call asked for: the lead's one open call task for it is moved to the new moment, or raised. */
export const callAsked: DealHost['callAsked'] = async (tx, deal, call, by) => {
  const askId = by.toUserId === null ? null : await callTask(tx, deal, call.dueAt, by.toUserId, by);
  await recordActivity(tx, {
    ...entryOn(deal),
    kind: 'customer_call_requested',
    body: {
      ...viaOf(by),
      namedAt: call.namedAt?.toISOString() ?? null,
      dueAt: call.dueAt.toISOString(),
    },
    actor: CUSTOMER,
    capturedAt: by.at,
  });
  await wakeParked(tx, deal, by.at);
  const about = { kind: 'lead', ref: deal.id } as const;
  return { askId, send: await notify(tx, deal, 'customer_call_requested', about, by) };
};

async function callTask(
  tx: DbTransaction,
  { tenantId, id: leadId }: DealRef,
  dueAt: Date,
  assigneeUserId: string,
  { at }: CustomerNews,
): Promise<string> {
  const open = await openTaskRaisedBy(tx, tenantId, leadId, ['customer_call_request']);
  if (open === null) {
    const provenance = 'customer_call_request';
    const task = { tenantId, leadId, assigneeUserId, kind: 'call', provenance, dueAt } as const;
    return raiseTask(tx, { ...task, raisedBy: null, at });
  }
  await moveTaskDue(tx, tenantId, open.id, { dueAt, assigneeUserId });
  return open.id;
}

/**
 * The notice of a customer's act, to whoever its registered rules name — the person the page names
 * standing as the subject's owner, who is told whatever their own lead scope is: the
 * customer's page already names them. `about` is the record the notice opens.
 */
async function notify(
  tx: DbTransaction,
  { tenantId }: DealRef,
  type: NotificationType,
  about: { readonly kind: 'proposal' | 'lead'; readonly ref: string },
  by: CustomerNews,
): Promise<string[]> {
  const { wordsIn, quietHours } = DealNotice.of(by.notice);
  const people = { ownerUserId: by.toUserId, assigneeUserId: null, awaits: null };
  const recipients = await recipientsFor(tx, tenantId, type, people, async () => true);
  const notice = { tenantId, type, subjectKind: about.kind, subjectRef: about.ref };
  return recordNotificationsTo(
    tx,
    recipients,
    { ...notice, emittedAt: by.at },
    wordsIn,
    quietHours,
  );
}
