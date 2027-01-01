/**
 * The workflows a product of this repo needs to run the studio, for the ONE entry its worker builds its
 * bundle from (`scripts/build-workflow-bundle.mjs`).
 *
 * Temporal resolves a workflow by exported function name across the whole bundle: one that is left out,
 * or whose name is not the contract's, starts and then fails every task, with no error before. So each
 * area's `<area>.public.ts` asserts its names against the contract's, and each worker's `main.ts`
 * asserts that its bundle has all of these.
 */
export * from './catalog/catalog.workflows';
export * from './documents/documents.workflows';
export * from './outbox/outbox.workflows';
export * from './studio/studio.workflows';
export * from './usage/usage.workflows';
