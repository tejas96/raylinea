import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';
import { API, API_LOG } from './api-log';

/* The seed signs companies up through the api and removes none, so it runs only against the test
   database: both URLs name `raylinea_test` (the test-database prefix, `CLAUDE.md` §5), and the api
   this config starts reads them, since a shell variable wins over `.env.local`. A server already
   listening is never reused: it may be one serving `raylinea_dev`. */
const TEST_DATABASE = 'raylinea_test';
/* `.env.local` fills only what the shell left unset, so the prefix's test URLs stand; it gives the
   seed its `DEV_OTP_CODE`. */
try {
  process.loadEnvFile(fileURLToPath(new URL('../../.env.local', import.meta.url)));
} catch (error) {
  // No local file: the guard below then refuses, naming the prefix. Anything else is a broken
  // file, which must not read as a missing prefix.
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}
const databaseNameOf = (url: string | undefined) => {
  if (!url) return undefined;
  try {
    return new URL(url).pathname.replace(/^\//, '');
  } catch {
    return undefined;
  }
};
if (
  ![process.env.DATABASE_URL, process.env.DATABASE_ADMIN_URL].every(
    (url) => databaseNameOf(url) === TEST_DATABASE,
  )
) {
  throw new Error(
    `The QA seed runs only on ${TEST_DATABASE}: put the test-database prefix in front of the command (CLAUDE.md §5).`,
  );
}

/** Playwright is the seed's runner alone: it starts the api, and no browser opens. */
export default defineConfig({
  testDir: '.',
  testMatch: 'seed.setup.ts',
  fullyParallel: true,
  retries: 0,
  workers: 3,
  reporter: 'list',
  metadata: { api: API, otpCode: process.env.DEV_OTP_CODE ?? '' },
  /* The seed talks to the api alone, and the api runs the invite message's step against Temporal,
     so it mints Temporal's token first, as the `api` launch configuration does. */
  webServer: {
    command: `bash -c 'mkdir -p "$(dirname "${API_LOG}")"; pnpm -w infra:token && exec pnpm --filter @raylinea/api start >> "${API_LOG}" 2>&1'`,
    url: `${API}/health/ready`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
