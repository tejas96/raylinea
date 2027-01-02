import { initContract } from '@ts-rest/core';
import { accountRoutes } from './account';
import { authRoutes } from './auth';
import { companyRoutes } from './company';
import { customerRoutes } from './customer/customer-routes';
import { dataRequestRoutes } from './customer/data-request';
import { paperRoutes } from './customer/paper';
import { sharedRefusals } from './error';
import { eventRoutes, noticeRoutes } from './event';
import { factRoutes } from './fact';
import { fileRoutes } from './file';
import { healthContract } from './health';
import { homeRoutes } from './home';
import { leadImportRoutes } from './lead/lead-import';
import { leadRoutes } from './lead/lead-routes';
import { leadSetUpRoutes } from './lead/lead-set-up';
import { territoryRoutes } from './lead/territory';
import { marketPackContract, marketRoutes } from './market';
import { noteRoutes } from './note';
import { numberRoutes } from './number';
import { placeRoutes } from './place';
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
// Customers, their papers and what they ask about their data.
export * from './customer/customer';
export type { TimelineEntry } from './customer/customer-routes';
export type { DataRequestCase, KeptData } from './customer/data-request';
export type { OpenedPaperLink, Paper, PaperFile } from './customer/paper';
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
// Leads, how a company works with them, and old lists that become some.
export * from './lead/lead';
export type {
  ImportField,
  ImportProblem,
  LeadImport,
  LeadImportRow,
} from './lead/lead-import';
export * from './lead/lead-list';
export type * from './lead/lead-set-up';
export type { NewTerritory, Territories, Territory } from './lead/territory';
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
export type { FoundPlace, FoundPlaces } from './place';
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

/**
 * Every route stands under `/v2`, because the live app on `main` answers in another shape at addresses we
 * use too. Two stay where they are: what other systems ask by a fixed address (`health`), and what both
 * answer alike (`marketPack`).
 *
 * The types are written by name, never inferred: written out, all routes together are longer than the
 * compiler can store.
 */
type Areas = {
  auth: typeof authRoutes;
  company: typeof companyRoutes;
  registration: typeof registrationRoutes;
  account: typeof accountRoutes;
  team: typeof teamRoutes;
  role: typeof roleRoutes;
  profile: typeof profileRoutes;
  market: typeof marketRoutes;
  file: typeof fileRoutes;
  event: typeof eventRoutes;
  notice: typeof noticeRoutes;
  task: typeof taskRoutes;
  search: typeof searchRoutes;
  fact: typeof factRoutes;
  number: typeof numberRoutes;
  home: typeof homeRoutes;
  support: typeof supportRoutes;
  lead: typeof leadRoutes;
  leadSetUp: typeof leadSetUpRoutes;
  leadImport: typeof leadImportRoutes;
  territory: typeof territoryRoutes;
  customer: typeof customerRoutes;
  paper: typeof paperRoutes;
  dataRequest: typeof dataRequestRoutes;
  note: typeof noteRoutes;
  place: typeof placeRoutes;
};
const router: ReturnType<typeof initContract>['router'] = initContract().router;
type UnderV2 = ReturnType<typeof router<Areas, '/v2', { pathPrefix: '/v2' }>>;
const v2: UnderV2 = router(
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
    lead: leadRoutes,
    leadSetUp: leadSetUpRoutes,
    leadImport: leadImportRoutes,
    territory: territoryRoutes,
    customer: customerRoutes,
    paper: paperRoutes,
    dataRequest: dataRequestRoutes,
    note: noteRoutes,
    place: placeRoutes,
  },
  { pathPrefix: '/v2' },
);

// What a controller serves: the same routes, at their whole address.
export const authContract: UnderV2['auth'] = v2.auth;
export const companyContract: UnderV2['company'] = v2.company;
export const registrationContract: UnderV2['registration'] = v2.registration;
export const accountContract: UnderV2['account'] = v2.account;
export const teamContract: UnderV2['team'] = v2.team;
export const roleContract: UnderV2['role'] = v2.role;
export const profileContract: UnderV2['profile'] = v2.profile;
export const marketContract: UnderV2['market'] = v2.market;
export const fileContract: UnderV2['file'] = v2.file;
export const eventContract: UnderV2['event'] = v2.event;
export const noticeContract: UnderV2['notice'] = v2.notice;
export const taskContract: UnderV2['task'] = v2.task;
export const searchContract: UnderV2['search'] = v2.search;
export const factContract: UnderV2['fact'] = v2.fact;
export const numberContract: UnderV2['number'] = v2.number;
export const homeContract: UnderV2['home'] = v2.home;
export const supportContract: UnderV2['support'] = v2.support;
export const leadContract: UnderV2['lead'] = v2.lead;
export const leadSetUpContract: UnderV2['leadSetUp'] = v2.leadSetUp;
export const leadImportContract: UnderV2['leadImport'] = v2.leadImport;
export const territoryContract: UnderV2['territory'] = v2.territory;
export const customerContract: UnderV2['customer'] = v2.customer;
export const paperContract: UnderV2['paper'] = v2.paper;
export const dataRequestContract: UnderV2['dataRequest'] = v2.dataRequest;
export const noteContract: UnderV2['note'] = v2.note;
export const placeContract: UnderV2['place'] = v2.place;

type Root = { health: typeof healthContract; marketPack: typeof marketPackContract } & UnderV2;
type RootOptions = { strictStatusCodes: true; commonResponses: typeof sharedRefusals };

/**
 * The root API contract. A module adds its routes to `Areas` and `v2` above — contract FIRST, then
 * implementation; the contract diff is the API review surface.
 * Every route answers in the declared statuses only, and carries the shared 400, 403, 409 and 500.
 */
export type ApiContract = ReturnType<typeof router<Root, string, RootOptions>>;
export const apiContract: ApiContract = router(
  { health: healthContract, marketPack: marketPackContract, ...v2 },
  { strictStatusCodes: true, commonResponses: sharedRefusals },
);
