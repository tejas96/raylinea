import { type ApiEnv, loadApiEnv } from '@raylinea/env/server';
import { envOrExit } from '@raylinea/server/env';

/** What apps/api reads: every server's keys, and its own for sign-in, invites, billing and push. */
export const ENV: Readonly<ApiEnv> = envOrExit(loadApiEnv);
