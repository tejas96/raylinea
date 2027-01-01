import { loadStudioWorkerEnv } from '@raylinea/env/server';
import { startWorker, studioJobs } from '@raylinea/jobs';
import type * as studioWorkflows from '@raylinea/jobs/workflows';
import * as bundledWorkflows from './worker.workflows';

// The bundle's one entry has the studio's workflows: `jobs.workflows.ts` says what one left out does.
bundledWorkflows satisfies typeof studioWorkflows;

void startWorker({ loadEnv: loadStudioWorkerEnv, appDir: __dirname, registrations: studioJobs });
