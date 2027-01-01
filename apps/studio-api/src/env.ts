import { loadStudioApiEnv, type StudioApiEnv } from '@raylinea/env/server';
import { envOrExit } from '@raylinea/server/env';

/** What only the studio's server reads; the shared code under it reads `@raylinea/server/env`. */
export const ENV: Readonly<StudioApiEnv> = envOrExit(loadStudioApiEnv);
