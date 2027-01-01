import * as activity from './activity';
import * as audit from './audit';
import * as billing from './billing';
import * as bomRates from './bom-rates';
import * as catalogImport from './catalog-import';
import * as catalogPlatform from './catalog-platform';
import * as catalogTenant from './catalog-tenant';
import * as checkout from './checkout';
import * as coastline from './coastline';
import * as crmDailySweep from './crm-daily-sweep';
import * as customer from './customer';
import * as customerLink from './customer-link';
import * as dashboard from './dashboard';
import * as deal from './deal';
import * as design from './design';
import * as designDrawings from './design-drawings';
import * as designHouse from './design-house';
import * as designPaper from './design-paper';
import * as designSign from './design-sign';
import * as designStage from './design-stage';
import * as designVersion from './design-version';
import * as dunning from './dunning';
import * as energyEstimate from './energy-estimate';
import * as energyStart from './energy-start';
import * as entitlement from './entitlement';
import * as file from './file';
import * as identity from './identity';
import * as invitation from './invitation';
import * as invoice from './invoice';
import * as lead from './lead';
import * as leadFile from './lead-file';
import * as leadHistory from './lead-history';
import * as leadImport from './lead-import';
import * as leadVisitBooking from './lead-visit-booking';
import * as market from './market';
import * as memberPhoto from './member-photo';
import * as notification from './notification';
import * as outbox from './outbox';
import * as payments from './payments';
import * as planChange from './plan-change';
import * as priceBook from './price-book';
import * as project from './project';
import * as projectInstallation from './project-installation';
import * as projectPapers from './project-papers';
import * as proposal from './proposal';
import * as settings from './settings';
import * as siteWeather from './site-weather';
import * as steelFrame from './steel-frame';
import * as stormPoint from './storm-point';
import * as subject from './subject';
import * as task from './task';
import * as tenant from './tenant';
import * as tenantCounter from './tenant-counter';
import * as usage from './usage';
import * as weatherTableLoad from './weather-table-load';

/**
 * Every table the migrations built, as one object: what `createDb` describes to Drizzle and what
 * the schema-parity invariant compares against the live database. A new area is a file beside
 * these and one spread here.
 */
export const schema = {
  ...market,
  ...tenant,
  ...identity,
  ...audit,
  ...invitation,
  ...notification,
  ...file,
  ...memberPhoto,
  ...settings,
  ...subject,
  ...catalogPlatform,
  ...catalogTenant,
  ...catalogImport,
  ...priceBook,
  ...outbox,
  ...billing,
  ...checkout,
  ...planChange,
  ...entitlement,
  ...usage,
  ...dunning,
  ...invoice,
  ...customer,
  ...lead,
  ...leadHistory,
  ...leadFile,
  ...tenantCounter,
  ...payments,
  ...project,
  ...projectPapers,
  ...projectInstallation,
  ...activity,
  ...task,
  ...leadVisitBooking,
  ...leadImport,
  ...crmDailySweep,
  ...dashboard,
  ...deal,
  ...proposal,
  ...design,
  ...bomRates,
  ...designDrawings,
  ...designHouse,
  ...designPaper,
  ...designSign,
  ...designStage,
  ...designVersion,
  ...steelFrame,
  ...customerLink,
  ...energyEstimate,
  ...energyStart,
  ...siteWeather,
  ...stormPoint,
  ...coastline,
  ...weatherTableLoad,
};

export * from './activity';
export * from './audit';
export * from './billing';
export * from './bom-rates';
export * from './catalog-import';
export * from './catalog-platform';
export * from './catalog-tenant';
export * from './checkout';
export * from './coastline';
export * from './crm-daily-sweep';
export * from './customer';
export * from './customer-link';
export * from './dashboard';
export * from './deal';
export * from './design';
export * from './design-drawings';
export * from './design-house';
export * from './design-paper';
export * from './design-sign';
export * from './design-stage';
export * from './design-version';
export * from './dunning';
export * from './energy-estimate';
export * from './energy-start';
export * from './entitlement';
export * from './file';
export * from './identity';
export * from './invitation';
export * from './invoice';
export * from './lead';
export * from './lead-file';
export * from './lead-history';
export * from './lead-import';
export * from './lead-visit-booking';
export * from './market';
export * from './member-photo';
export * from './notification';
export * from './outbox';
export * from './payments';
export * from './plan-change';
export * from './price-book';
export * from './project';
export * from './project-installation';
export * from './project-papers';
export * from './proposal';
export * from './settings';
export * from './site-weather';
export * from './steel-frame';
export * from './storm-point';
export * from './subject';
export * from './task';
export * from './tenant';
export * from './tenant-counter';
export * from './usage';
export * from './weather-table-load';
