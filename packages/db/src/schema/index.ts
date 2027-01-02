import * as company from './company';
import * as customer from './customer';
import * as customerWord from './customer-word';
import * as event from './event';
import * as file from './file';
import * as lead from './lead';
import * as leadImport from './lead-import';
import * as leadSetUp from './lead-set-up';
import * as link from './link';
import * as market from './market';
import * as number from './number';
import * as outbox from './outbox';
import * as person from './person';
import * as support from './support';
import * as task from './task';
import * as team from './team';
import * as tenant from './tenant';

/**
 * Every table the migrations built, as one object: what `createDb` describes to Drizzle and what
 * the schema-parity invariant compares against the live database. A new area is a file beside
 * these and one spread here.
 */
export const schema = {
  ...market,
  ...tenant,
  ...outbox,
  ...person,
  ...team,
  ...company,
  ...event,
  ...file,
  ...task,
  ...link,
  ...number,
  ...support,
  ...customer,
  ...customerWord,
  ...leadSetUp,
  ...leadImport,
  ...lead,
};

export * from './company';
export { companyRowColumns } from './company-row';
export { creationKeyColumns } from './creation-key';
export * from './customer';
export * from './customer-word';
export * from './event';
export * from './file';
export * from './lead';
export * from './lead-import';
export * from './lead-set-up';
export * from './link';
export * from './market';
export * from './number';
export * from './outbox';
export * from './person';
export * from './support';
export * from './task';
export * from './team';
export * from './tenant';
