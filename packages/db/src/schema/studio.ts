/**
 * The studio's tables, and no other: what `@raylinea/studio-server` and the server base under it may
 * query, and what the studio's own database holds (`studio-migrations/`). A table is defined once; the
 * product around the studio has these, all but the cards (`studio-cards.ts`), and its own. From a file
 * that holds both, the studio's are named.
 */
export * from './audit';
export * from './bom-rates';
export * from './catalog-import';
export * from './catalog-platform';
export * from './catalog-tenant';
export * from './coastline';
export * from './customer-link';
export * from './deal';
export * from './design';
export * from './design-drawings';
export * from './design-house';
export * from './design-paper';
export * from './design-sign';
export * from './design-stage';
export * from './design-version';
export * from './energy-estimate';
export * from './energy-start';
export * from './file';
export {
  measurementSystem,
  membershipRole,
  membershipStatus,
  numberEntry,
  platformKind,
  rolePreset,
  studioHelper,
  tenantMembership,
  userAccount,
} from './identity';
export {
  dealSegment,
  leadLifecycleState,
  leadStage,
  roofType,
  supplyPhase,
} from './lead';
export * from './market';
export * from './outbox';
export * from './price-book';
export * from './proposal';
export {
  brandingSettings,
  businessProfile,
  proposalTemplateSettings,
  taxRegistration,
  timelineTemplate,
  trancheTemplate,
  trancheTemplateLine,
} from './settings';
export * from './site-weather';
export * from './steel-frame';
export * from './storm-point';
export * from './studio-cards';
export * from './tenant';
export * from './tenant-counter';
export { usageEvent, usageMeter } from './usage';
export * from './weather-table-load';
