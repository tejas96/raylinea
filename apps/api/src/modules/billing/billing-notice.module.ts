import { Module } from '@nestjs/common';
import { MarketModule } from '@raylinea/server/market';
import { AuthModule } from '../auth/auth.public';
import { CompanySettingsModule } from '../company-settings/company-settings.public';
import { NotificationModule } from '../notification/notification.public';
import { BillingNoticeActivityRegistration } from './billing-notice.activities';
import { BillingNoticeAdminRepository } from './billing-notice.admin.repository';
import { BillingNoticeService } from './billing-notice.service';
import { BillingNoticeCandidatesAdminRepository } from './billing-notice-candidates.admin.repository';

/**
 * The billing notices: the dunning ladder and the trial nudges, told in the
 * app, by push and by the market's SMS text.
 *
 * A module of its own beside `BillingModule`, not inside it: the notices need the people to tell and
 * each company's quiet window, and nothing that charges or limits does. Nothing but `AppModule`
 * imports this one; the charge clears notices through `clearOpenNotices`, a function on the charge's
 * own transaction.
 */
@Module({
  imports: [AuthModule, MarketModule, NotificationModule, CompanySettingsModule],
  providers: [
    BillingNoticeService,
    BillingNoticeAdminRepository,
    BillingNoticeCandidatesAdminRepository,
    BillingNoticeActivityRegistration,
  ],
})
export class BillingNoticeModule {}
