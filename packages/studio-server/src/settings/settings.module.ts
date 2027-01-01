import { Module } from '@nestjs/common';
import { FileModule } from '@raylinea/server/file';
import { MarketModule } from '@raylinea/server/market';
import { SettingsAdminRepository } from './settings.admin.repository';
import { SettingsBrandingRepository } from './settings.branding.repository';
import { SettingsBrandingService } from './settings.branding.service';
import { SettingsController } from './settings.controller';
import { SettingsRepository } from './settings.repository';
import { SettingsService } from './settings.service';
import { SettingsTemplatesRepository } from './settings.templates.repository';
import { SettingsTemplatesService } from './settings.templates.service';
import { SettingsTranchesRepository } from './settings.tranches.repository';

/**
 * What the company's documents read: its profile, its registrations, its look, the templates and its
 * holidays. It reads the tenant's market pack for the tax formats and the holiday floor, and asks
 * the file module whether a logo is the company's own; whoever makes a company calls its seed inside
 * the creation transaction, never the other way round.
 */
@Module({
  imports: [MarketModule, FileModule],
  controllers: [SettingsController],
  providers: [
    SettingsService,
    SettingsTemplatesService,
    SettingsBrandingService,
    SettingsRepository,
    SettingsBrandingRepository,
    SettingsTemplatesRepository,
    SettingsTranchesRepository,
    SettingsAdminRepository,
  ],
  exports: [SettingsService],
})
export class SettingsModule {}
