/**
 * The settings module's export surface (apps/api/CLAUDE.md §Local conventions): the module, the
 * seed the tenant-creation transaction runs so a company is never observed without its defaults,
 * those defaults in one reader's words, and the service whose `quietHoursOf` holds a notification's push.
 */
export { documentDefaultsIn } from './internal/document-defaults';
export {
  richTextWire,
  trancheLineFromWire,
  trancheLineWire,
  trancheTemplateWire,
} from './internal/wire';
export { seedTenantSettings } from './settings.admin.repository';
export { SettingsCollectionsService } from './settings.collections.service';
export { SettingsModule } from './settings.module';
export { type ProposalSettings, SettingsService } from './settings.service';
