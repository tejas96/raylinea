import { Module } from '@nestjs/common';
import { MarketModule } from '@raylinea/server/market';
import { SettingsModule } from '@raylinea/studio-server/settings';
import { CollectionsSettingsRepository } from './company-settings.collections.repository';
import { CollectionsSettingsService } from './company-settings.collections.service';
import { CompanySettingsController } from './company-settings.controller';
import { HolidaysRepository } from './company-settings.holidays.repository';
import { OnboardingController } from './company-settings.onboarding.controller';
import { OnboardingRepository } from './company-settings.onboarding.repository';
import { OnboardingService } from './company-settings.onboarding.service';
import { QuietHoursRepository } from './company-settings.quiet-hours.repository';
import { QuietHoursService } from './company-settings.quiet-hours.service';

/**
 * The company's settings that no document reads: when its staff are not pushed, its own holidays,
 * where its customers send money, and the setup corridor. What a proposal or a paper reads is the studio's own
 * (`@raylinea/studio-server/settings`).
 */
@Module({
  imports: [MarketModule, SettingsModule],
  controllers: [CompanySettingsController, OnboardingController],
  providers: [
    QuietHoursService,
    QuietHoursRepository,
    CollectionsSettingsService,
    CollectionsSettingsRepository,
    HolidaysRepository,
    OnboardingService,
    OnboardingRepository,
  ],
  exports: [QuietHoursService, CollectionsSettingsService],
})
export class CompanySettingsModule {}
