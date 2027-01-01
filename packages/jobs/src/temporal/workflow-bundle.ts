import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Where a worker app's pre-built workflow bundle lives, and the assertion that it is actually there.
 *
 * The bundle is built at BUILD time (`scripts/build-workflow-bundle.mjs`), not at boot. Two
 * reasons, and both are about production rather than convenience:
 *
 *  - bundling at boot means the worker needs a bundler, its loaders and the workflow SOURCE
 *    in the runtime image, and a determinism-breaking import would first be discovered on the
 *    machine rather than in CI;
 *  - the artifact is then a named, inspectable file that a build can fail on.
 *
 * A MISSING bundle must stop the process. Falling back to `workflowsPath` would silently
 * bundle at boot and the whole guarantee above would evaporate on the one day it mattered.
 */
export function builtWorkflowBundle(appDir: string): string {
  // An app runs from `dist`, or from `src` under `tsx watch`; the build writes into `dist` alone.
  const path = join(appDir, '..', 'dist', 'workflow-bundle.js');
  if (!existsSync(path)) {
    throw new Error(
      `Temporal workflow bundle missing at ${path}. Build the worker app: the bundle is a BUILD ` +
        'artifact, and booting without it would silently bundle at runtime and lose the CI ' +
        'determinism check.',
    );
  }
  return path;
}
