import { loadServerEnv, type ServerEnv } from '@raylinea/env/server';

/**
 * The environment, or no boot. The READ and the validation live in @raylinea/env — this only
 * decides what a failure MEANS in a server.
 *
 * console.error, not the Nest logger: this runs before the DI container exists. exit(1) rather
 * than a thrown stack trace, because the operator needs the bad keys, not our call stack.
 */
export function envOrExit<Env extends ServerEnv>(load: () => Env): Readonly<Env> {
  try {
    return Object.freeze(load());
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

/** What the code of every server reads. An app reads its own keys from its own `env.ts`. */
export const ENV = envOrExit(loadServerEnv);
export type { ServerEnv };
