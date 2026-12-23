import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';
import { API, API_LOG } from './support/api-log';

const WEB = 'http://localhost:3002';

/* A flow's support file reads a constant from `@raylinea/ui`, whose barrel reaches the proposal
   pictures. A bundler turns a picture import into its address; this runner would read the file as
   code and stop every spec at load. Here a picture import is its own address, which no flow draws.
   The runner loads every file through its module hooks, so the rule is a hook registered after
   them (the last one registered is asked first); each worker reads this config again, so it holds
   in every process. */
registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith('.jpg')) return nextLoad(url, context);
    return {
      format: 'commonjs',
      source: `module.exports = ${JSON.stringify(url)};`,
      shortCircuit: true,
    };
  },
});

/* The flows sign companies up through the api and remove none, so off CI they run only against
   the test database: both URLs name `raylinea_test` (the test-database prefix, `CLAUDE.md` §5), and the
   api this config starts reads them, since a shell variable wins over `.env.local`. Off CI a
   server already listening is never reused either: it may be one serving `raylinea_dev`. */
const ON_CI = process.env.CI !== undefined;
const TEST_DATABASE = 'raylinea_test';
/* `.env.local` fills only what the shell left unset, so the prefix's test URLs stand; it gives the
   seed its `DEV_OTP_CODE`. CI sets its variables itself. */
if (!ON_CI) {
  try {
    process.loadEnvFile(fileURLToPath(new URL('../../.env.local', import.meta.url)));
  } catch (error) {
    // No local file: the guard below then refuses, naming the prefix. Anything else is a broken
    // file, which must not read as a missing prefix.
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}
/* The QA companies are seeded only when asked by name (`--project qa-seed`), never in CI and never
   by a run of the flows: the seed needs the worker and Temporal, which a flow run does not. */
const SEEDING =
  !ON_CI &&
  (process.env.RAYLINEA_QA_SEED === 'on' || process.argv.some((arg) => arg.includes('qa-seed')));
/* Each Playwright worker reads this config again without the command line: it inherits the choice. */
if (SEEDING) process.env.RAYLINEA_QA_SEED = 'on';
const databaseNameOf = (url: string | undefined) => {
  if (!url) return undefined;
  try {
    return new URL(url).pathname.replace(/^\//, '');
  } catch {
    return undefined;
  }
};
if (
  !ON_CI &&
  ![process.env.DATABASE_URL, process.env.DATABASE_ADMIN_URL].every(
    (url) => databaseNameOf(url) === TEST_DATABASE,
  )
) {
  throw new Error(
    `The web flows run locally only on ${TEST_DATABASE}: put the test-database prefix in front of the command (CLAUDE.md §5).`,
  );
}

/**
 * The web suite, against the BUILT api and web. `webServer` is the one thing that starts them: in
 * CI, whose ports are free, it starts both; locally it starts both too, on the test database, once
 * 3002 and 8084 are free. Every flow runs at the two viewports the rule item 1 names. `retries: 0` — a flake
 * is a bug to fix, never a pass on the second try; the trace of a failure is kept for replay.
 */
export default defineConfig({
  testDir: './web',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  retries: 0,
  /* Local only: cap the browsers so the api keeps its cores — the note below measured seven workers
     starving it into ten-second answers. CI is left on its default, untouched. */
  workers: ON_CI ? undefined : 3,
  forbidOnly: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  /* Reduced motion: the door's sky and every page's glow loop on, and a
     headless browser draws them in software, a whole core each, so seven workers starved the api
     into ten-second answers. A flow asserts words, roles and states, never motion (frames are
     measured on their own), as the phone flows run with the emulator's animations off. */
  use: { baseURL: WEB, trace: 'retain-on-failure', contextOptions: { reducedMotion: 'reduce' } },
  projects: [
    { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 } } },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1536, height: 960 } },
    },
    ...(SEEDING
      ? [
          {
            name: 'qa-seed',
            testMatch: 'qa-seed.setup.ts',
            metadata: { api: API, otpCode: process.env.DEV_OTP_CODE ?? '' },
          },
        ]
      : []),
  ],
  /* The seed talks to the api alone, and the api runs the invite message's step against Temporal,
     so it mints Temporal's token first, as the `api` launch configuration does. */
  webServer: [
    {
      command: `bash -c 'mkdir -p "$(dirname "${API_LOG}")"; ${SEEDING ? 'pnpm -w infra:token && ' : ''}exec pnpm --filter @raylinea/api start >> "${API_LOG}" 2>&1'`,
      url: `${API}/health/ready`,
      reuseExistingServer: ON_CI,
      timeout: 60_000,
    },
    ...(SEEDING
      ? []
      : [
          {
            command: 'pnpm --filter @raylinea/web start',
            url: WEB,
            reuseExistingServer: ON_CI,
            timeout: 60_000,
          },
        ]),
  ],
});
