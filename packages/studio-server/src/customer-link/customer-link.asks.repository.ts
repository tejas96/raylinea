import { Inject, Injectable } from '@nestjs/common';
import { callbackRequest, customerQuestion, type TenantPool } from '@raylinea/db/studio';
import {
  callBackDueAt,
  callRequestDueAt,
  consentedCallTime,
  type MessagingWindow,
} from '@raylinea/domain';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { dealHost, type ReadyNotice } from '../deal/deal.public';
import {
  gone,
  heldVisit,
  type LinkActOutcome,
  newsOf,
  refused,
  respondRefusal,
} from './customer-link.act-effects.repository';
import { CustomerProjectsRegistry } from './customer-link.projects.repository';
import type { PresentedToken } from './customer-link.token.admin.repository';

/**
 * What the customer asks on their link, in any phase: a question, or a call. Each
 * is their own words or their own consent, kept untouched; the host gives each to the person the
 * page names, so the reply has an owner — and the page never shows an answer.
 */
@Injectable()
export class CustomerLinkAsksRepository {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TENANT_DB) private readonly db: TenantPool,
    @Inject(CustomerProjectsRegistry) private readonly projects: CustomerProjectsRegistry,
  ) {}

  /** A question: the words as written, and somebody to answer them. */
  question(
    token: PresentedToken,
    text: string,
    notice: ReadyNotice,
    window: MessagingWindow,
    now: number,
  ): Promise<LinkActOutcome> {
    const at = new Date(now);
    return this.db.withTenantTransaction(token.tenantId, async (tx) => {
      const held = await heldVisit(tx, token, this.projects, now);
      if (held === null) return gone();
      const { visit, deal } = held;
      const refusal = respondRefusal(visit, 'ask');
      if (refusal !== null || visit.serving.kind !== 'serves')
        return refused(refusal ?? 'link_off');
      const dueAt = new Date(callBackDueAt(now, deal.timeZone, window));
      const ask = { text, dueAt };
      const { askId, send } = await dealHost().asked(tx, deal, ask, newsOf(visit, notice, at));
      await tx.insert(customerQuestion).values({
        tenantId: visit.tenantId,
        linkId: visit.linkId,
        dealId: visit.dealId,
        phase: visit.serving.phase,
        questionText: text,
        askedAt: at,
        taskId: askId,
      });
      return { outcome: 'done', send };
    });
  }

  /**
   * A call asked for: the request is the customer's timestamped consent. It is due at the time they
   * named, or at the next lawful moment; a second request moves the one that is open.
   */
  callRequest(
    token: PresentedToken,
    namedAt: number | null,
    notice: ReadyNotice,
    window: MessagingWindow,
    now: number,
  ): Promise<LinkActOutcome> {
    const at = new Date(now);
    return this.db.withTenantTransaction(token.tenantId, async (tx) => {
      const held = await heldVisit(tx, token, this.projects, now);
      if (held === null) return gone();
      const { visit, deal } = held;
      const refusal = respondRefusal(visit, 'ask');
      if (refusal !== null || visit.serving.kind !== 'serves')
        return refused(refusal ?? 'link_off');
      const consented = consentedCallTime(namedAt, now);
      const named = consented === null ? null : new Date(consented);
      const dueAt = new Date(callRequestDueAt(namedAt, now, deal.timeZone, window));
      const call = { namedAt: named, dueAt };
      const news = newsOf(visit, notice, at);
      const { askId, send } = await dealHost().callAsked(tx, deal, call, news);
      await tx.insert(callbackRequest).values({
        tenantId: visit.tenantId,
        linkId: visit.linkId,
        dealId: visit.dealId,
        phase: visit.serving.phase,
        requestedAt: at,
        namedAt: named,
        dueAt,
        taskId: askId,
      });
      return { outcome: 'done', send };
    });
  }
}
