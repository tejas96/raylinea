import { Inject, Injectable } from '@nestjs/common';
import {
  acceptanceRecord,
  type DbTransaction,
  linkEvent,
  type TenantPool,
} from '@raylinea/db/studio';
import {
  type DeviceClass,
  type LinkEventType,
  type LinkSection,
  type MarketPack,
  type ProposalAnswer,
} from '@raylinea/domain';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { dealHost, type HeldDeal, type ReadyNotice, type ToSend } from '../deal/deal.public';
import {
  recordAnswer,
  type ServedVersion,
  servedFigures,
  stampOpened,
} from '../proposals/proposals.public';
import {
  auditCustomerAct,
  gone,
  heldVisit,
  type LinkActOutcome,
  newsOf,
  refused,
  respondRefusal,
  versionOf,
} from './customer-link.act-effects.repository';
import { CustomerProjectsRegistry } from './customer-link.projects.repository';
import type { PresentedToken } from './customer-link.token.admin.repository';
import { isCompanyMember, type LinkVisit, visitOf } from './customer-link.visit.repository';

/** The one moment more than the link is recorded: the accepting session's own facts. */
export interface AcceptingSession {
  readonly networkAddress: string;
  readonly userAgent: string;
}

export interface AnswerAsk {
  readonly answer: ProposalAnswer;
  /** The version the page showed, by id: a newer proposal's version of the same number is not it. */
  readonly versionId: string;
  /** The customer's own words on a change request or a decline, as written. */
  readonly words: string | null;
  readonly session: AcceptingSession;
  /** The company's market pack: what the served version's figures are judged current against. */
  readonly pack: MarketPack;
}

const ANSWER_EVENT: Readonly<Record<ProposalAnswer, LinkEventType>> = {
  accept: 'accepted',
  negotiate: 'negotiate_requested',
  decline: 'declined',
};
const ANSWER_AUDIT = {
  accept: 'customer_link.accepted',
  negotiate: 'customer_link.negotiation_requested',
  decline: 'customer_link.declined',
} as const;
/**
 * What the customer does to a proposal on their link: opens it, reads
 * it, answers it. Each act is one transaction of the link's own company: the deal is held first,
 * the link is read after the lock, a refusal writes nothing, and what stands is written with its
 * audit entry and told to the host.
 */
@Injectable()
export class CustomerLinkActsRepository {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TENANT_DB) private readonly db: TenantPool,
    @Inject(CustomerProjectsRegistry) private readonly projects: CustomerProjectsRegistry,
  ) {}

  /** The link's deal as it stands, with no lock: what an act's words are rendered from. */
  visit(token: PresentedToken, now: number): Promise<LinkVisit | null> {
    return this.db.withTenantTransaction(token.tenantId, (tx) =>
      visitOf(tx, token, this.projects, now),
    );
  }

  /**
   * One open: the link, the moment and a device class — nothing of the reader.
   * The first open of the version the link serves stamps the proposal and
   * is told to the host. A link that does not serve records nothing.
   */
  opened(
    token: PresentedToken,
    deviceClass: DeviceClass,
    notice: ReadyNotice,
    now: number,
  ): Promise<ToSend> {
    const at = new Date(now);
    return this.db.withTenantTransaction(token.tenantId, async (tx) => {
      const held = await heldVisit(tx, token, this.projects, now);
      if (held === null || held.visit.serving.kind !== 'serves') return [];
      const { visit, deal } = held;
      const served = held.visit.serving.phase === 'proposal' ? visit.served : null;
      await tx.insert(linkEvent).values({
        tenantId: visit.tenantId,
        linkId: visit.linkId,
        eventType: 'opened',
        occurredAt: at,
        proposalVersion: served?.version ?? null,
        deviceClass,
      });
      await auditCustomerAct(tx, visit, 'customer_link.opened', at);
      return served === null ? [] : firstOpen(tx, deal, visit, served, deviceClass, notice, at);
    });
  }

  /** Whether `userId` is an active member of the link's company — whichever company they act under. */
  belongsToCompany(token: PresentedToken, userId: string): Promise<boolean> {
    return this.db.withTenantTransaction(token.tenantId, (tx) =>
      isCompanyMember(tx, token.tenantId, userId),
    );
  }

  /** How long a section was on screen — the product's own evidence, on a serving proposal page only. */
  viewed(token: PresentedToken, section: LinkSection, seconds: number, now: number): Promise<void> {
    return this.db.withTenantTransaction(token.tenantId, async (tx) => {
      const visit = await visitOf(tx, token, this.projects, now);
      if (visit === null || visit.serving.kind !== 'serves' || visit.served === null) return;
      if (visit.serving.phase !== 'proposal') return;
      await tx.insert(linkEvent).values({
        tenantId: visit.tenantId,
        linkId: visit.linkId,
        eventType: 'section_viewed',
        occurredAt: new Date(now),
        proposalVersion: visit.served.version,
        section,
        durationSeconds: seconds,
      });
    });
  }

  /**
   * Accept, a change asked, or a decline: one answer per version,
   * re-checked on the server against the version the link serves now. Only this writes an
   * acceptance; nothing here creates a project or marks a deal lost.
   */
  answer(
    token: PresentedToken,
    ask: AnswerAsk,
    notice: ReadyNotice,
    now: number,
  ): Promise<LinkActOutcome> {
    const at = new Date(now);
    return this.db.withTenantTransaction(token.tenantId, async (tx) => {
      const held = await heldVisit(tx, token, this.projects, now);
      if (held === null) return gone();
      const { visit, deal } = held;
      const refusal = respondRefusal(visit, 'respond');
      if (refusal !== null || visit.served === null) return refused(refusal ?? 'link_off');
      if (ask.versionId !== visit.served.versionId) return refused('version_not_current');
      const result = await recordAnswer(tx, deal, {
        proposalId: visit.served.proposalId,
        version: visit.served.version,
        answer: ask.answer,
        figures: servedFigures(visit.served, ask.pack),
        at,
      });
      if (result.kind === 'refused') return refused(result.refusal);
      await writeAnswer(tx, visit, visit.served, ask, at);
      const { answer, words } = ask;
      const told = { ...versionOf(visit), answer, words };
      const send = await dealHost().answered(tx, deal, told, newsOf(visit, notice, at));
      return { outcome: 'done', send };
    });
  }
}

/** The first open of the served version: stamped once, and told to the host. */
async function firstOpen(
  tx: DbTransaction,
  deal: HeldDeal,
  visit: LinkVisit,
  served: ServedVersion,
  deviceClass: DeviceClass,
  notice: ReadyNotice,
  at: Date,
): Promise<ToSend> {
  const { proposalId, version } = served;
  if (!(await stampOpened(tx, visit.tenantId, { proposalId, version, at }))) return [];
  const on = { ...versionOf(visit), deviceClass };
  return dealHost().opened(tx, deal, on, newsOf(visit, notice, at));
}

/** An answer's own rows: the link's event, the acceptance where it is one, and the audit entry. */
async function writeAnswer(
  tx: DbTransaction,
  visit: LinkVisit,
  served: ServedVersion,
  ask: AnswerAsk,
  at: Date,
): Promise<void> {
  await tx.insert(linkEvent).values({
    tenantId: visit.tenantId,
    linkId: visit.linkId,
    eventType: ANSWER_EVENT[ask.answer],
    occurredAt: at,
    proposalVersion: served.version,
    words: ask.answer === 'accept' ? null : ask.words,
  });
  if (ask.answer === 'accept') {
    // Written once, at this moment: nothing of the session is kept while a customer only reads.
    await tx.insert(acceptanceRecord).values({
      tenantId: visit.tenantId,
      linkId: visit.linkId,
      tokenId: visit.tokenId,
      contactId: visit.contactId,
      proposalId: served.proposalId,
      proposalVersionId: served.versionId,
      challenge: 'off',
      networkAddress: ask.session.networkAddress,
      userAgent: ask.session.userAgent,
      acceptedAt: at,
    });
  }
  await auditCustomerAct(tx, visit, ANSWER_AUDIT[ask.answer], at, served.proposalId);
}
