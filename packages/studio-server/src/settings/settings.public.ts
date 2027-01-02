/**
 * The settings module's export surface (apps/api/CLAUDE.md §Local conventions): the module, the
 * seed the tenant-creation transaction runs so a company is never observed without its defaults,
 * those defaults in one reader's words, and the service.
 */
export { documentDefaultsIn } from './internal/document-defaults';
export {
  richTextWire,
  trancheLineFromWire,
  trancheLineWire,
  trancheTemplateWire,
} from './internal/wire';
export { seedTenantSettings } from './settings.admin.repository';
export {
  type ProposalDefaultsToWrite,
  writeBrandColour,
  writeProposalDefaults,
} from './settings.defaults.admin.repository';
export { SettingsModule } from './settings.module';
export { SettingsRoutesModule } from './settings.routes.module';
export { type ProposalSettings, SettingsService } from './settings.service';
