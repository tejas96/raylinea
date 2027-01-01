/**
 * The company settings' export surface (apps/api/CLAUDE.md §Local conventions): the module, the seed
 * the tenant-creation transaction runs, the window a notification's push is held against, and where
 * a customer sends money.
 */
export { CollectionsSettingsService } from './company-settings.collections.service';
export { CompanySettingsModule } from './company-settings.module';
export { QuietHoursService } from './company-settings.quiet-hours.service';
export { seedCompanySettings } from './company-settings.seed.repository';
