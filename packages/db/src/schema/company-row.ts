import { uuid } from 'drizzle-orm/pg-core';
import { uuidv7 } from '../uuid';
import { tenant } from './tenant';

/** The two columns that every row of a company starts with. Its migration arms them (`arm_company_table`). */
export function companyRowColumns() {
  return {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenant.id),
  };
}
