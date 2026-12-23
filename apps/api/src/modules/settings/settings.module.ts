import { Module } from '@nestjs/common';
import { FileModule } from '../file/file.public';
import { MarketModule } from '../market/market.public';
import { SettingsAdminRepository } from './settings.admin.repository';
import { SettingsBrandingRepository } from './settings.branding.repository';
import { SettingsBrandingService } from './settings.branding.service';
import { SettingsCollectionsRepository } from './settings.collections.repository';
import { SettingsCollectionsService } from './settings.collections.service';
import { SettingsController } from './settings.controller';
import { SettingsOnboardingController } from './settings.onboarding.controller';
import { SettingsOnboardingRepository } from './settings.onboarding.repository';
import { SettingsOnboardingService } from './settings.onboarding.service';
import { QuietHoursRepository } from './settings.quiet-hours.repository';
import { SettingsRepository } from './settings.repository';
import { SettingsService } from './settings.service';
import { SettingsTemplatesRepository } from './settings.templates.repository';
import { SettingsTemplatesService } from './settings.templates.service';
import { SettingsTranchesRepository } from './settings.tranches.repository';

/**
 * Tenant settings and the setup corridor. It reads the tenant's market pack for
 * the tax formats and the holiday floor, and asks the file module whether a logo is the company's
 * own; the tenant module calls its seed inside the creation
 * transaction and reads a company's quiet hours through the public surface, never the other way
 * round.
 */
@Module({
  imports: [MarketModule, FileModule],
  controllers: [SettingsController, SettingsOnboardingController],
  providers: [
    SettingsService,
    SettingsTemplatesService,
    SettingsBrandingService,
    SettingsCollectionsService,
    SettingsOnboardingService,
    SettingsRepository,
    SettingsBrandingRepository,
    SettingsCollectionsRepository,
    SettingsTemplatesRepository,
    SettingsTranchesRepository,
    SettingsOnboardingRepository,
    SettingsAdminRepository,
    QuietHoursRepository,
  ],
  exports: [SettingsService, SettingsCollectionsService],
})
export class SettingsModule {}
