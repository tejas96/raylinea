/**
 * The ONE place Node reads `process.env`. Everything else imports a typed result from here.
 *
 * Memoized per target: parse once, fail once, at startup — not on the first request that
 * happens to touch a variable. Each loader is a function rather than a top-level const so
 * importing this module has no side effect; a consumer that never calls a loader never reads
 * the environment.
 *
 * Credential FILES are read here too — `./temporal` — for the same reason: a Node-only read
 * belongs behind a declared server entry, and both services must read an identity one way.
 *
 * The cache is written with an explicit `if`, not `cache ??= …`. Biome's noAssignInExpressions
 * rejects the terser form and is right to: an assignment hidden inside a return expression
 * reads as side-effect-free when it is exactly the opposite.
 */
import { parseEnv } from './parse';
import { type ApiEnv, apiEnvSchema } from './schema/api';
import { type InvariantsEnv, invariantsEnvSchema } from './schema/invariants';
import { type ServerEnv, serverEnvSchema } from './schema/server';
import { type StudioApiEnv, studioApiEnvSchema } from './schema/studio-api';
import {
  type StudioWorkerEnv,
  studioWorkerEnvSchema,
  type WorkerEnv,
  workerEnvSchema,
} from './schema/worker';

export type { TemporalIdentityEnv, TemporalTlsOptions } from './temporal';
export { createIdentityTokenReader, temporalTlsFrom, watchIdentityToken } from './temporal';

let apiCache: ApiEnv | undefined;
export function loadApiEnv(): ApiEnv {
  if (!apiCache) apiCache = parseEnv(apiEnvSchema, process.env, 'apps/api');
  return apiCache;
}

let serverCache: ServerEnv | undefined;
export function loadServerEnv(): ServerEnv {
  if (!serverCache) serverCache = parseEnv(serverEnvSchema, process.env, 'packages/server');
  return serverCache;
}

let studioApiCache: StudioApiEnv | undefined;
export function loadStudioApiEnv(): StudioApiEnv {
  if (!studioApiCache) {
    studioApiCache = parseEnv(studioApiEnvSchema, process.env, 'apps/studio-api');
  }
  return studioApiCache;
}

let workerCache: WorkerEnv | undefined;
export function loadWorkerEnv(): WorkerEnv {
  if (!workerCache) workerCache = parseEnv(workerEnvSchema, process.env, 'apps/worker');
  return workerCache;
}

let studioWorkerCache: StudioWorkerEnv | undefined;
export function loadStudioWorkerEnv(): StudioWorkerEnv {
  if (!studioWorkerCache) {
    studioWorkerCache = parseEnv(studioWorkerEnvSchema, process.env, 'apps/studio-worker');
  }
  return studioWorkerCache;
}

let invariantsCache: InvariantsEnv | undefined;
export function loadInvariantsEnv(): InvariantsEnv {
  if (!invariantsCache) {
    invariantsCache = parseEnv(invariantsEnvSchema, process.env, 'tests/invariants');
  }
  return invariantsCache;
}

// Types come from the schemas (re-exported by the root entry), not re-declared here — one
// definition each, or `ApiEnv` would mean two different things depending on the import path.
export type { ApiEnv } from './schema/api';
export type { InvariantsEnv } from './schema/invariants';
export type { ServerEnv } from './schema/server';
export type { StudioApiEnv } from './schema/studio-api';
export type { StudioWorkerEnv, WorkerEnv } from './schema/worker';
