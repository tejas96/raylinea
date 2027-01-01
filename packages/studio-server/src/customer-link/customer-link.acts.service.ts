import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { type CustomerPage, LINK_ACT_NOT_TAKEN } from '@raylinea/contracts';
import {
  callBackWindowOf,
  type DeviceClass,
  formatPhone,
  type LinkSection,
  type ProposalAnswer,
} from '@raylinea/domain';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import { dealHost, type NoticeFacts, type ReadyNotice } from '../deal/deal.public';
import { SettingsService } from '../settings/settings.public';
import { type LinkActOutcome, viaOf } from './customer-link.act-effects.repository';
import { type AcceptingSession, CustomerLinkActsRepository } from './customer-link.acts.repository';
import { CustomerLinkAsksRepository } from './customer-link.asks.repository';
import { CustomerLinkPageService } from './customer-link.page.service';
import type { PresentedToken } from './customer-link.token.admin.repository';
import type { LinkVisit } from './customer-link.visit.repository';

const noSuchLink = () => new NotFoundException('No such link.');

/** What a notice says of an act, less the customer's name. */
type SaidOfAct = NoticeFacts extends infer Facts
  ? Facts extends { readonly customer: string }
    ? Omit<Facts, 'customer'>
    : never
  : never;

/**
 * The customer's acts on their link: each makes the notice it will
 * send ready before it takes its locks, writes in one transaction, has it sent after the commit,
 * and answers the page as it then stands — the acknowledgement is the page itself.
 */
@Injectable()
export class CustomerLinkActsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CustomerLinkActsRepository) private readonly acts: CustomerLinkActsRepository,
    @Inject(CustomerLinkAsksRepository) private readonly asks: CustomerLinkAsksRepository,
    @Inject(CustomerLinkPageService) private readonly pages: CustomerLinkPageService,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  private async presented(token: string): Promise<PresentedToken> {
    const presented = await this.pages.presented(token);
    if (presented === null) throw noSuchLink();
    return presented;
  }

  /** The notice an act will send, from the deal as it stands before the act. */
  private async noticeOf(
    presented: PresentedToken,
    now: number,
    of: (visit: LinkVisit) => SaidOfAct,
  ): Promise<ReadyNotice> {
    const visit = await this.acts.visit(presented, now);
    if (visit === null) throw noSuchLink();
    const { formats } = await this.settings.packOf(presented.tenantId);
    const { customerName, customerPhoneE164: phone } = visit;
    const customer = customerName ?? (phone === null ? '' : formatPhone(formats, phone));
    const facts = { ...of(visit), customer } as NoticeFacts;
    return dealHost().readyNotice(presented.tenantId, facts);
  }

  /** The page after the act, or the status the act's outcome declares. */
  private async settled(
    presented: PresentedToken,
    outcome: LinkActOutcome,
    now: number,
  ): Promise<CustomerPage> {
    if (outcome.outcome === 'gone') throw noSuchLink();
    if (outcome.outcome === 'refused') {
      throw new ContractException(
        LINK_ACT_NOT_TAKEN,
        'This was not recorded. Read the page again to see where it stands.',
        HttpStatus.UNPROCESSABLE_ENTITY,
        undefined,
        { refusal: outcome.refusal },
      );
    }
    await dealHost().sendAfterSave(presented.tenantId, outcome.send, new Date(now));
    const page = await this.pages.pageOf(presented, Date.now());
    if (page === null) throw noSuchLink();
    return page;
  }

  /**
   * One open — never recorded for a member of the link's own company looking at the page,
   * whichever company they are signed in under; a person who belongs to none of it
   * is a customer like any other.
   */
  async opened(
    token: string,
    deviceClass: DeviceClass,
    reader: string | null,
    now: number,
  ): Promise<void> {
    const presented = await this.presented(token);
    if (await this.isInsider(presented, reader)) return;
    const notice = await this.noticeOf(presented, now, (visit) => ({
      of: 'opened',
      number: visit.served?.number ?? '',
    }));
    const send = await this.acts.opened(presented, deviceClass, notice, now);
    await dealHost().sendAfterSave(presented.tenantId, send, new Date(now));
  }

  async viewed(
    token: string,
    section: LinkSection,
    seconds: number,
    reader: string | null,
    now: number,
  ): Promise<void> {
    const presented = await this.presented(token);
    if (!(await this.isInsider(presented, reader))) {
      await this.acts.viewed(presented, section, seconds, now);
    }
  }

  /** The signed-in reader belongs to the link's own company, by any of their memberships. */
  private async isInsider(presented: PresentedToken, reader: string | null): Promise<boolean> {
    return reader !== null && (await this.acts.belongsToCompany(presented, reader));
  }

  async answer(
    token: string,
    ask: {
      readonly answer: ProposalAnswer;
      readonly versionId: string;
      readonly words: string | null;
    },
    session: AcceptingSession,
    now: number,
  ): Promise<CustomerPage> {
    const presented = await this.presented(token);
    const notice = await this.noticeOf(presented, now, (visit) => {
      const number = visit.served?.number ?? '';
      if (ask.answer === 'accept') {
        return { of: 'accepted', number, via: viaOf(visit) };
      }
      return ask.answer === 'decline'
        ? { of: 'declined', number }
        : { of: 'change_asked', number, words: ask.words ?? '' };
    });
    const pack = await this.settings.packOf(presented.tenantId);
    const outcome = await this.acts.answer(presented, { ...ask, session, pack }, notice, now);
    return this.settled(presented, outcome, now);
  }

  async question(token: string, text: string, now: number): Promise<CustomerPage> {
    const presented = await this.presented(token);
    const notice = await this.noticeOf(presented, now, () => ({ of: 'question', text }));
    const window = await this.windowOf(presented.tenantId);
    return this.settled(
      presented,
      await this.asks.question(presented, text, notice, window, now),
      now,
    );
  }

  async callRequest(token: string, at: string | null, now: number): Promise<CustomerPage> {
    const presented = await this.presented(token);
    const notice = await this.noticeOf(presented, now, () => ({ of: 'call' }));
    const window = await this.windowOf(presented.tenantId);
    const namedAt = at === null ? null : Date.parse(at);
    return this.settled(
      presented,
      await this.asks.callRequest(presented, namedAt, notice, window, now),
      now,
    );
  }

  /** The market's calling window on the company's clock — when a call the customer did not time falls due. */
  private async windowOf(tenantId: string) {
    return callBackWindowOf((await this.settings.packOf(tenantId)).callingRules, null);
  }
}
