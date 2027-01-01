import { loadWorkerEnv } from '@raylinea/env/server';
import { startWorker, studioJobs } from '@raylinea/jobs';
import type * as studioWorkflows from '@raylinea/jobs/workflows';
import {
  billingNoticesWorkerRegistration,
  billingOverageWorkerRegistration,
  billingReconcileWorkerRegistration,
  billingWorkerRegistration,
} from './modules/billing/billing.public';
import { crmWorkerRegistration } from './modules/crm/crm.public';
import { invoiceDocumentWorkerRegistration } from './modules/documents/documents.public';
import { notificationWorkerRegistration } from './modules/notification/notification.public';
import { platformWorkerRegistration } from './modules/platform/platform.public';
import { reportingWorkerRegistration } from './modules/reporting/reporting.public';
import { teamWorkerRegistration } from './modules/team/team.public';
import * as bundledWorkflows from './worker.workflows';

// The bundle's one entry has the studio's workflows: `jobs.workflows.ts` says what one left out does.
bundledWorkflows satisfies typeof studioWorkflows;

// The ROOT composes: it is the one file that knows which areas exist. A new area is one line here
// plus its own folder.
void startWorker({
  loadEnv: loadWorkerEnv,
  appDir: __dirname,
  registrations: [
    ...studioJobs,
    platformWorkerRegistration,
    crmWorkerRegistration,
    teamWorkerRegistration,
    billingWorkerRegistration,
    billingReconcileWorkerRegistration,
    billingNoticesWorkerRegistration,
    billingOverageWorkerRegistration,
    invoiceDocumentWorkerRegistration,
    notificationWorkerRegistration,
    reportingWorkerRegistration,
  ],
});
