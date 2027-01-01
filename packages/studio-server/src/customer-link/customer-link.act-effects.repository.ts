import { customerLink, type DbTransaction } from '@raylinea/db/studio';
import { LINK_CEILINGS, type ProposalActRefusal } from '@raylinea/domain';
import { recordAuditEntry } from '@raylinea/server/audit';
import { and, eq } from 'drizzle-orm';
import {
  type CustomerNews,
  dealHost,
  type HeldDeal,
  type ReadyNotice,
  type ToSend,
} from '../deal/deal.public';
import type { CustomerProjectsRegistry } from './customer-link.projects.repository';
import type { PresentedToken } from './customer-link.token.admin.repository';
import { type LinkVisit, visitOf } from './customer-link.visit.repository';

/*
 * What every act of a customer on their link shares, on the act's own
 * transaction: the deal held before anything is read, the reasons an act is not taken, and what it
 * leaves — its audit entry and its news to the host — attributed to the link and its contact, never
 * to a user.
 */

export type LinkActRefusal = ProposalActRefusal | 'link_off' | 'ceiling_met';

/** How a customer's act ended: written, with what the host still sends; refused; or no link. */
export type LinkActOutcome =
  | { readonly outcome: 'done'; readonly send: ToSend }
  | { readonly outcome: 'refused'; readonly refusal: LinkActRefusal }
  | { readonly outcome: 'gone' };

/** The link's row is gone: the act answers as an unknown token does. */
export const gone = () => ({ outcome: 'gone' }) as const;
export const refused = (refusal: LinkActRefusal) => ({ outcome: 'refused', refusal }) as const;

/** The link's deal, held first; then everything else, read after the lock. */
export interface HeldVisit {
  readonly visit: LinkVisit;
  readonly deal: HeldDeal;
}

export async function heldVisit(
  tx: DbTransaction,
  token: PresentedToken,
  projects: CustomerProjectsRegistry,
  now: number,
): Promise<HeldVisit | null> {
  const [link] = await tx
    .select({ dealId: customerLink.dealId })
    .from(customerLink)
    .where(and(eq(customerLink.tenantId, token.tenantId), eq(customerLink.id, token.linkId)));
  if (link === undefined) return null;
  const deal = await dealHost().holdOfCompany(tx, token.tenantId, link.dealId);
  const visit = await visitOf(tx, token, projects, now);
  return deal === null || visit === null ? null : { visit, deal };
}

/** The customer's act as the host is told of it. */
export const newsOf = (visit: LinkVisit, notice: ReadyNotice, at: Date): CustomerNews => ({
  via: viaOf(visit),
  toUserId: visit.person?.userId ?? null,
  notice,
  at,
});
export const viaOf = (visit: LinkVisit) => ({
  linkLabel: visit.label,
  contactName: visit.contactName,
});

/** The served version an entry names; an act that reached here without one is a broken read. */
export function versionOf(visit: LinkVisit) {
  if (visit.served === null) throw new Error(`link ${visit.linkId} serves no version`);
  const { proposalId, number, version } = visit.served;
  return { proposalId, number, version };
}

/**
 * Why a respond act is not taken before anything is read of the proposal: the
 * link does not serve, the phase grants no answer, or the link's hourly ceiling is met. A question
 * and a call request are open in every phase; an answer only while the phase grants `respond`.
 */
export function respondRefusal(visit: LinkVisit, act: 'respond' | 'ask'): LinkActRefusal | null {
  if (visit.serving.kind !== 'serves') return 'link_off';
  if (act === 'respond' && !visit.serving.rights.includes('respond')) return 'link_off';
  return visit.respondsInWindow >= LINK_CEILINGS.respondsPerHour ? 'ceiling_met' : null;
}

type CustomerAuditEvent =
  | 'customer_link.opened'
  | 'customer_link.accepted'
  | 'customer_link.negotiation_requested'
  | 'customer_link.declined';

/**
 * The audit entry of a customer's act: its actor is the link — which names its
 * contact — never a user. An answer's subject is the proposal it was given on; an open's, the link.
 */
export function auditCustomerAct(
  tx: DbTransaction,
  visit: LinkVisit,
  eventType: CustomerAuditEvent,
  at: Date,
  proposalId?: string,
): Promise<void> {
  return recordAuditEntry(tx, {
    tenantId: visit.tenantId,
    eventType,
    actorKind: 'customer_link',
    actorRef: visit.linkId,
    occurredAt: at,
    blocked: false,
    subjectKind: proposalId === undefined ? 'customer_link' : 'proposal',
    subjectRef: proposalId ?? visit.linkId,
    changePayload: null,
  });
}
