import * as market from './market';
import * as outbox from './outbox';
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
};

export { creationKeyColumns } from './creation-key';
export * from './market';
export * from './outbox';
export * from './tenant';
