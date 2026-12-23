import { execFileSync } from 'node:child_process';
import path from 'node:path';

/** Where the local api listens. */
export const API = 'http://localhost:8084';

/**
 * The api's output: the `api` and `api-built` launch configurations write it here, and so does the
 * seed's own server. The development delivery writes each invite link into it
 * (`message-delivery.development.ts`).
 */
export const API_LOG = path.join(
  execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim(),
  '.qa',
  'api.log',
);
