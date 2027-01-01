import { Module } from '@nestjs/common';
import { MarketModule } from '@raylinea/server/market';
import { AuthModule } from '../auth/auth.public';
import { CompanySettingsModule } from '../company-settings/company-settings.public';
import { NotificationModule } from '../notification/notification.public';
import { InvitationActivityRegistration } from './invitation.activities';
import { InvitationAdminRepository } from './invitation.admin.repository';
import { InvitationAnswersAdminRepository } from './invitation.answers.admin.repository';
import { InvitationAnswersService } from './invitation.answers.service';
import { InvitationController } from './invitation.controller';
import { InvitationMessageService } from './invitation.message.service';
import { InvitationRepository } from './invitation.repository';
import { InvitationService } from './invitation.service';

/**
 * The team invite. Its text leaves through the auth module's message rail
 * from a step the worker's `inviteMessage` run calls after the send commits, and it hands an
 * accepted person to the auth module's session, so the front door stays the one place a session
 * is opened or moved.
 */
@Module({
  imports: [AuthModule, MarketModule, NotificationModule, CompanySettingsModule],
  controllers: [InvitationController],
  providers: [
    InvitationService,
    InvitationAnswersService,
    InvitationRepository,
    InvitationAdminRepository,
    InvitationAnswersAdminRepository,
    InvitationMessageService,
    InvitationActivityRegistration,
  ],
})
export class InvitationModule {}
