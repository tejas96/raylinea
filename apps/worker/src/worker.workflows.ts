/**
 * The ONE entry the workflow bundle is built from (`packages/jobs/scripts/build-workflow-bundle.mjs`):
 * the studio's workflows and every area's here, re-exported. Temporal resolves a workflow by exported name across the whole
 * bundle, so an area left out here starts, then fails every task with no type error.
 */
export * from '@raylinea/jobs/workflows';
export * from './modules/billing/billing.workflows';
export * from './modules/crm/crm.workflows';
export * from './modules/documents/documents.workflows';
export * from './modules/notification/notification.workflows';
export * from './modules/platform/platform.workflows';
export * from './modules/reporting/reporting.workflows';
export * from './modules/team/team.workflows';
