import { Module } from '@nestjs/common';
import { FileModule } from '@raylinea/server/file';
import { MarketModule } from '@raylinea/server/market';
import { SettingsBrandingRepository } from './settings.branding.repository';
import { SettingsBrandingService } from './settings.branding.service';
import { SettingsController } from './settings.controller';
import { SettingsModule } from './settings.module';
import { SettingsTemplatesRepository } from './settings.templates.repository';
import { SettingsTemplatesService } from './settings.templates.service';
import { SettingsTranchesRepository } from './settings.tranches.repository';

/**
 * The routes a company's own people change these settings by. An app that is sent them by a product
 * (`settings.defaults.admin.repository.ts`) mounts none of this.
 */
@Module({
  imports: [MarketModule, FileModule, SettingsModule],
  controllers: [SettingsController],
  providers: [
    SettingsTemplatesService,
    SettingsBrandingService,
    SettingsBrandingRepository,
    SettingsTemplatesRepository,
    SettingsTranchesRepository,
  ],
})
export class SettingsRoutesModule {}
