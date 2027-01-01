import { Module } from '@nestjs/common';
import { MarketModule } from '@raylinea/server/market';
import { AuthModule } from '../auth/auth.public';
import { CompanySettingsModule } from '../company-settings/company-settings.public';
import { NotificationModule } from '../notification/notification.public';
import { TenantAdminRepository } from './tenant.admin.repository';
import { TenantController } from './tenant.controller';
import { JoinRequestRepository } from './tenant.join-request.repository';
import { JoinRequestService } from './tenant.join-request.service';
import { MyMembershipRepository } from './tenant.my-membership.repository';
import { TenantOwnersRepository } from './tenant.owners.repository';
import { TenantRepository } from './tenant.repository';
import { TenantService } from './tenant.service';

@Module({
  imports: [AuthModule, MarketModule, NotificationModule, CompanySettingsModule],
  controllers: [TenantController],
  providers: [
    TenantService,
    JoinRequestService,
    TenantAdminRepository,
    TenantRepository,
    MyMembershipRepository,
    TenantOwnersRepository,
    JoinRequestRepository,
  ],
  exports: [TenantService],
})
export class TenantModule {}
