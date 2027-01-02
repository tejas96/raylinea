import { initContract } from '@ts-rest/core';
import { authContract } from './auth';
import { companyContract } from './company';
import { sharedRefusals } from './error';
import { eventContract, noticeContract } from './event';
import { factContract } from './fact';
import { fileContract } from './file';
import { healthContract } from './health';
import { homeContract } from './home';
import { marketPackContract } from './market';
import { numberContract } from './number';
import { profileContract } from './profile';
import { roleContract } from './role';
import { searchContract } from './search';
import { taskContract } from './task';
import { teamContract } from './team';

// Sign-in, the company, its people and their rights.
export * from './auth';
export * from './common';
export * from './company';
// The one shape of every condition that a company writes.
export * from './condition';
export * from './error';
// What happened, and who is told.
export * from './event';
// What is known of a record.
export * from './fact';
export * from './file';
export * from './health';
// The first page, and what waits in the menu.
export * from './home';
// What every list of records takes.
export * from './list';
// The languages a person can choose.
export * from './locale';
// The market pack read: the envelope and its keys.
export * from './market';
export * from './number';
export * from './person';
// Where a stored file's bytes go.
export * from './ports/object-store';
export * from './profile';
export * from './role';
export * from './search';
export * from './task';
export * from './team';
// Words the product says, minted only by packages/i18n.
export type { TranslatedText } from './translated-text';

const c = initContract();

/**
 * The root API contract. A module mounts its router here — contract FIRST,
 * then implementation; the contract diff is the API review surface.
 * Every route answers in the declared statuses only, and carries the shared 400, 403, 409 and 500.
 */
export const apiContract = c.router(
  {
    health: healthContract,
    marketPack: marketPackContract,
    auth: authContract,
    company: companyContract,
    team: teamContract,
    role: roleContract,
    profile: profileContract,
    file: fileContract,
    event: eventContract,
    notice: noticeContract,
    task: taskContract,
    search: searchContract,
    fact: factContract,
    number: numberContract,
    home: homeContract,
  },
  { strictStatusCodes: true, commonResponses: sharedRefusals },
);
export type ApiContract = typeof apiContract;
