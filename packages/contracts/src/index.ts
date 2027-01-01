import { initContract } from '@ts-rest/core';
import { sharedRefusals } from './error';
import { healthContract } from './health';
import { marketPackContract } from './market';

export * from './common';
export * from './error';
export * from './health';
// UI language identity: its own file because non-contract consumers (packages/i18n, the
// Lingui CLI config) read it.
export * from './locale';
// The market pack read: the envelope and its keys.
export * from './market';
// Where a stored file's bytes go.
export * from './ports/object-store';
// Words the product says, minted only by packages/i18n.
export type { TranslatedText } from './translated-text';

const c = initContract();

/**
 * The root API contract. A module mounts its router here — contract FIRST,
 * then implementation; the contract diff is the API review surface.
 * Every route answers in the declared statuses only, and carries the shared 400, 403 and 500.
 */
export const apiContract = c.router(
  {
    health: healthContract,
    marketPack: marketPackContract,
  },
  { strictStatusCodes: true, commonResponses: sharedRefusals },
);
export type ApiContract = typeof apiContract;
