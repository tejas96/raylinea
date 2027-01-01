import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { JoinRequest, RequestedCompany, SessionProjection } from '@raylinea/contracts';
import { formatPhone } from '@raylinea/domain';
import { joinRequestNotice } from '@raylinea/i18n';
import { MarketPackService } from '@raylinea/server/market';
import { QuietHoursService } from '../company-settings/company-settings.public';
import {
  NotificationPushService,
  renderedInEveryLanguage,
} from '../notification/notification.public';
import { TenantAdminRepository } from './tenant.admin.repository';
import { JoinRequestRepository } from './tenant.join-request.repository';

/**
 * The join request: someone signing up asks the company they typed to add them. The
 * company is matched again here from the typed name and city — never taken from the caller — and
 * the oldest match is the one the steer named. The request is a notice to each of its active EPC
 * Owners and nothing else; the invite the owner then sends is the answer.
 */
@Injectable()
export class JoinRequestService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TenantAdminRepository) private readonly crossTenant: TenantAdminRepository,
    @Inject(JoinRequestRepository) private readonly joins: JoinRequestRepository,
    @Inject(QuietHoursService) private readonly quiet: QuietHoursService,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
    @Inject(NotificationPushService) private readonly push: NotificationPushService,
  ) {}

  async request(
    session: SessionProjection,
    body: JoinRequest,
    now: Date,
  ): Promise<RequestedCompany> {
    if (session.membership !== null) {
      throw new ConflictException('You already belong to a company.');
    }
    const [company] = await this.crossTenant.similar(body.companyName, body.city);
    if (company === undefined) {
      throw new NotFoundException('No company has this name and city.');
    }
    const pack = await this.markets.currentPackOf(company.marketCode);
    const asker = { name: body.name, phone: formatPhone(pack.formats, session.actor.phoneE164) };
    const wordsIn = await renderedInEveryLanguage((translate) =>
      joinRequestNotice(translate, asker, company.companyName),
    );
    const written = await this.joins.notifyOwners(
      company.id,
      session.actor.userId,
      wordsIn,
      await this.quiet.of(company.id),
      now,
    );
    await this.push.deliverAfterCommit(company.id, written, now);
    return { companyName: company.companyName, city: company.city };
  }
}
