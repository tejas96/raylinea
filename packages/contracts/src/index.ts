import { initContract } from '@ts-rest/core';
import { accountRoutes } from './account';
import { authRoutes } from './auth';
import { companyRoutes } from './company';
import { sharedRefusals } from './error';
import { eventRoutes, noticeRoutes } from './event';
import { factRoutes } from './fact';
import { fileRoutes } from './file';
import { healthContract } from './health';
import { homeRoutes } from './home';
import { marketPackContract, marketRoutes } from './market';
import { numberRoutes } from './number';
import { profileRoutes } from './profile';
import { registrationRoutes } from './registration';
import { roleRoutes } from './role';
import { searchRoutes } from './search';
import { supportRoutes } from './support';
import { taskRoutes } from './task';
import { teamRoutes } from './team';

// Where the company is paid.
export * from './account';
// Sign-in, the company, its people and their rights.
export * from './auth';
// The filters in the address of a list, read without a schema.
export { readColumnFilters } from './column-filter';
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
export type {
  Invitation,
  InvitationList,
  InviteRequest,
  SentInvitation,
} from './invitation';
// What every list of records takes.
export * from './list';
// The languages a person can choose.
export * from './locale';
// The market pack read: the envelope and its keys.
export * from './market';
export * from './number';
// Apart from `common`, whose schemas a screen does not need.
export * from './page-size';
export * from './person';
// Where a stored file's bytes go.
export * from './ports/object-store';
export * from './profile';
export * from './registration';
export * from './role';
export * from './search';
// What a person writes to whoever runs the product.
export type { SupportMessage } from './support';
export * from './task';
export * from './team';
// Words the product says, minted only by packages/i18n.
export type { TranslatedText } from './translated-text';

const c = initContract();

/**
 * Every route stands under `/v2`, because the live app on `main` answers in another shape at addresses we
 * use too. Two stay where they are: what other systems ask by a fixed address (`health`), and what both
 * answer alike (`marketPack`).
 */
const v2 = c.router(
  {
    auth: authRoutes,
    company: companyRoutes,
    registration: registrationRoutes,
    account: accountRoutes,
    team: teamRoutes,
    role: roleRoutes,
    profile: profileRoutes,
    market: marketRoutes,
    file: fileRoutes,
    event: eventRoutes,
    notice: noticeRoutes,
    task: taskRoutes,
    search: searchRoutes,
    fact: factRoutes,
    number: numberRoutes,
    home: homeRoutes,
    support: supportRoutes,
  },
  { pathPrefix: '/v2' },
);

// What a controller serves: the same routes, at their whole address.
export const authContract = v2.auth;
export const companyContract = v2.company;
export const registrationContract = v2.registration;
export const accountContract = v2.account;
export const teamContract = v2.team;
export const roleContract = v2.role;
export const profileContract = v2.profile;
export const marketContract = v2.market;
export const fileContract = v2.file;
export const eventContract = v2.event;
export const noticeContract = v2.notice;
export const taskContract = v2.task;
export const searchContract = v2.search;
export const factContract = v2.fact;
export const numberContract = v2.number;
export const homeContract = v2.home;
export const supportContract = v2.support;

/**
 * The root API contract. A module adds its routes to `v2` above — contract FIRST, then implementation;
 * the contract diff is the API review surface.
 * Every route answers in the declared statuses only, and carries the shared 400, 403, 409 and 500.
 */
export const apiContract = c.router(
  { health: healthContract, marketPack: marketPackContract, ...v2 },
  { strictStatusCodes: true, commonResponses: sharedRefusals },
);
export type ApiContract = typeof apiContract;
