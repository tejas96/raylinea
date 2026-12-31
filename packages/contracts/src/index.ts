import { initContract } from '@ts-rest/core';
import { auditContract } from './audit';
import { authContract } from './auth';
import { billingContract } from './billing';
import { billingDocumentContract, billingHomeContract } from './billing-home';
import { billingPlanChangeContract } from './billing-plan-change';
import { billingUsageContract } from './billing-usage';
import { catalogContract } from './catalog';
import { catalogImportContract } from './catalog-import';
import { catalogReleasesContract } from './catalog-releases';
import { activitiesContract } from './crm/activities';
import { leadAssignContract } from './crm/assign';
import { leadCallsContract } from './crm/calls';
import { leadCaptureContract } from './crm/capture';
import { contactsContract } from './crm/contacts';
import { leadEditsContract } from './crm/lead-edits';
import { leadFilesContract } from './crm/lead-files';
import { leadImportContract } from './crm/lead-import';
import { leadsContract } from './crm/leads';
import { leadLifecycleContract } from './crm/lifecycle';
import { customerMergeContract } from './crm/merge';
import { leadMessagesContract } from './crm/messages';
import { myDayContract } from './crm/my-day';
import { tasksContract } from './crm/tasks';
import { visitsContract } from './crm/visits';
import { customerLinksContract } from './customer-link/links';
import { customerLinkPublicContract } from './customer-link/public';
import { dashboardsContract } from './dashboards';
import { sharedRefusals } from './error';
import { fileContract } from './file';
import { healthContract } from './health';
import { invitationContract } from './invitation';
import { marketPackContract } from './market';
import { notificationContract } from './notification';
import { onboardingContract } from './onboarding';
import { priceBookContract } from './price-book';
import { pricingContract } from './pricing';
import { paymentsContract } from './projects/payments';
import { projectActsContract } from './projects/project-acts';
import { projectsContract } from './projects/projects';
import { designProposalContract } from './proposals/from-design';
import { proposalsContract } from './proposals/proposals';
import { savedPartsContract } from './proposals/saved-parts';
import { searchContract } from './search';
import { basisPaperContract } from './studio/basis-paper';
import { bomPaperContract } from './studio/bom-paper';
import { bomRatesContract } from './studio/bom-rates';
import { designProgramsContract } from './studio/design-programs';
import { designSignContract } from './studio/design-sign';
import { designStageContract } from './studio/design-stage';
import { drawingsPaperContract } from './studio/drawings-paper';
import { energyPaperContract } from './studio/energy-paper';
import { energyStartContract } from './studio/energy-start';
import { handoverPaperContract } from './studio/handover-paper';
import { paperSetContract } from './studio/paper-set';
import { roofPaperContract } from './studio/roof-paper';
import { steelFramesContract } from './studio/steel-frames';
import { placesContract, studioContract } from './studio/studio';
import { tenantContract } from './tenant';
import { tenantSettingsContract } from './tenant-settings';
import { userContract } from './user';

// The tenant's own append-only record of what the product performed.
export * from './audit';
// The front door: a phone and a code, the session, the token life.
export * from './auth';
export * from './billing';
export * from './billing-home';
export * from './billing-plan-change';
export * from './billing-usage';
// The company's identity facts: the profile and its tax registrations.
export * from './business-profile';
// The catalog: its closed sets, the resolved read and the tenant's writes.
export * from './catalog';
// The spreadsheet import: a stored price list becomes a job the wizard maps and runs.
export * from './catalog-import';
export * from './catalog-import-rows';
// The catalog's labelled releases.
export * from './catalog-releases';
// The too-old phone: the version header and the 426 every route may answer.
export * from './client-version';
// How customers pay the company: spread into the tenant settings router.
export * from './collections-settings';
export * from './common';
// The CRM: capture and dedupe, the inbox and list, assignment, lead detail and
// its acts, the timeline, contacts, visits, messages, tasks, the lead import and customer merge.
export * from './crm/activities';
export * from './crm/assign';
export * from './crm/calls';
export * from './crm/capture';
export * from './crm/contacts';
export * from './crm/lead-edits';
export * from './crm/lead-files';
export * from './crm/lead-import';
export * from './crm/lead-import-rows';
export * from './crm/leads';
export * from './crm/lifecycle';
export * from './crm/merge';
export * from './crm/messages';
export * from './crm/my-day';
export * from './crm/schemas';
export * from './crm/tasks';
export * from './crm/visits';
export * from './crm/vocabulary';
// The customer's link: the named links a company keeps, and the page a customer opens.
export * from './customer-link/links';
export * from './customer-link/pages';
export * from './customer-link/public';
export * from './customer-link/vocabulary';
// Content shapes a customer document is made of: per-language values, rich text.
export * from './dashboards';
export * from './document-content';
// The tenant's document defaults: branding, proposal, timeline and payment-term templates.
export * from './document-templates';
export * from './error';
// The one files table: declare, confirm, and a short-lived download link.
export * from './file';
export * from './health';
// The team invite: the send, the Team list, the landing and the one-step accept.
export * from './invitation';
// UI language identity: its own file because non-contract consumers (packages/i18n, the
// Lingui CLI config) read it. Re-exported here so no import path changes.
export * from './locale';
// The market pack read: the envelope and the tenant-readable keys, never the book.
export * from './market';
// The notification type registry and the record that is the truth.
export * from './notification';
// The setup corridor: resume, and the one prompt-point per skipped fact.
export * from './onboarding';
// The platform message rail (the code and the invite), the session projection and its port.
export * from './ports/billing-gateway';
export * from './ports/energy-source';
export * from './ports/identity-provider';
export * from './ports/message-delivery';
export * from './ports/object-store';
export * from './ports/push';
export * from './ports/roof-data';
export * from './ports/session';
// The price book: versioned non-catalog rates.
export * from './price-book';
export * from './pricing';
export * from './projects/money';
export * from './projects/money-due';
export * from './projects/payments';
export * from './projects/project-acts';
export * from './projects/projects';
export * from './projects/proposal-handoff';
export * from './projects/schemas';
// Proposals: the one commercial document on a lead, its versions and its share.
export * from './proposals/acts';
export * from './proposals/checklist';
export * from './proposals/detail';
export * from './proposals/document';
export * from './proposals/entries';
export * from './proposals/field-set';
export * from './proposals/from-design';
export * from './proposals/house';
export * from './proposals/money';
export * from './proposals/proposals';
export * from './proposals/saved-parts';
export * from './proposals/vocabulary';
// Global search: leads, customers, people and catalog items in one read.
export * from './search';
export * from './session';
export * from './studio';
// The tenant: signup, the tenant facts, the roster, the request-to-join steer.
export * from './tenant';
// Tenant settings: every setting's one home, and the resolved read.
export * from './tenant-settings';
// The payment-term templates: spread into the tenant settings router.
export * from './tranche-templates';
// Words the product says, minted only by packages/i18n.
export type { TranslatedText } from './translated-text';
// The account's own profile write.
export * from './user';

const c = initContract();

/** Every route answers in the declared statuses only, and carries the shared 400, 403 and 500. */
const ROOT_OPTIONS = { strictStatusCodes: true, commonResponses: sharedRefusals } as const;

/*
 * The root is built in two halves, each under the size the compiler will write out as one type:
 * one router of every route at once grew past it, and an inferred type that large stops the build.
 * A new area joins the half it belongs to; a half nearing the limit splits again.
 */
const platformRouters = c.router(
  {
    audit: auditContract,
    auth: authContract,
    billing: billingContract,
    billingDocument: billingDocumentContract,
    billingHome: billingHomeContract,
    billingPlanChange: billingPlanChangeContract,
    billingUsage: billingUsageContract,
    catalog: catalogContract,
    catalogImport: catalogImportContract,
    catalogReleases: catalogReleasesContract,
    file: fileContract,
    health: healthContract,
    invitation: invitationContract,
    marketPack: marketPackContract,
    notification: notificationContract,
    onboarding: onboardingContract,
    priceBook: priceBookContract,
    pricing: pricingContract,
    search: searchContract,
    tenant: tenantContract,
    tenantSettings: tenantSettingsContract,
    user: userContract,
  },
  ROOT_OPTIONS,
);

const crmRouters = c.router(
  {
    activities: activitiesContract,
    contacts: contactsContract,
    customerMerge: customerMergeContract,
    leadAssign: leadAssignContract,
    leadCalls: leadCallsContract,
    leadCapture: leadCaptureContract,
    leadEdits: leadEditsContract,
    leadFiles: leadFilesContract,
    leadImport: leadImportContract,
    leadLifecycle: leadLifecycleContract,
    leadMessages: leadMessagesContract,
    leads: leadsContract,
    myDay: myDayContract,
    tasks: tasksContract,
    visits: visitsContract,
  },
  ROOT_OPTIONS,
);

/** The delivery after Won: the projects' reads and acts, and *Mark won* that starts one. */
const deliveryRouters = c.router(
  {
    dashboards: dashboardsContract,
    payments: paymentsContract,
    projectActs: projectActsContract,
    projects: projectsContract,
  },
  ROOT_OPTIONS,
);

/** The sell loop: proposals, the company's saved parts, and both sides of the customer's link. */
const proposalRouters = c.router(
  {
    customerLinkPublic: customerLinkPublicContract,
    customerLinks: customerLinksContract,
    proposals: proposalsContract,
    savedParts: savedPartsContract,
  },
  ROOT_OPTIONS,
);

/**
 * What a design says on paper: its BOM, its year, its drawings and its files for other programs, its basis, the certificate of a roof and what goes
 * with the plant once it is built, and those papers as one PDF.
 */
const designPaperRouters = c.router(
  {
    bomPaper: bomPaperContract,
    drawingsPaper: drawingsPaperContract,
    designPrograms: designProgramsContract,
    energyPaper: energyPaperContract,
    basisPaper: basisPaperContract,
    handoverPaper: handoverPaperContract,
    roofPaper: roofPaperContract,
    paperSet: paperSetContract,
  },
  ROOT_OPTIONS,
);

/**
 * The design studio: a lead's designs and their site, the search that finds a site's place, the company's own steel
 * frames, what a BOM costs, and what a new design loses in a year.
 */
const studioRouters = c.router(
  {
    designProposal: designProposalContract,
    designSign: designSignContract,
    designStage: designStageContract,
    bomRates: bomRatesContract,
    energyStart: energyStartContract,
    places: placesContract,
    steelFrames: steelFramesContract,
    studio: studioContract,
  },
  ROOT_OPTIONS,
);

export type ApiContract = typeof platformRouters &
  typeof crmRouters &
  typeof deliveryRouters &
  typeof proposalRouters &
  typeof designPaperRouters &
  typeof studioRouters;

/**
 * The root API contract. Feature modules mount their routers here — contract FIRST,
 * then implementation; the contract diff is the API review surface (CLAUDE.md §2 Law 3).
 */
export const apiContract: ApiContract = {
  ...platformRouters,
  ...crmRouters,
  ...deliveryRouters,
  ...proposalRouters,
  ...designPaperRouters,
  ...studioRouters,
};
