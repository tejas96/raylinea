import { Module } from '@nestjs/common';
import { FileModule } from '@raylinea/server/file';
import { MarketModule } from '@raylinea/server/market';
import { SettingsAdminRepository } from './settings.admin.repository';
import { SettingsInForceController } from './settings.in-force.controller';
import { SettingsRepository } from './settings.repository';
import { SettingsService } from './settings.service';

/**
 * What the company's documents read: its profile, its registrations, its look and the templates. It
 * reads the tenant's market pack for the tax formats, and asks the file module whether a logo is the
 * company's own. Whoever makes a company calls its seed inside the creation transaction, never the other
 * way round. Its one route reads what is in force; an app whose people change these mounts
 * `SettingsRoutesModule` too.
 */
@Module({
  imports: [MarketModule, FileModule],
  controllers: [SettingsInForceController],
  providers: [SettingsService, SettingsRepository, SettingsAdminRepository],
  exports: [SettingsService],
})
export class SettingsModule {}
