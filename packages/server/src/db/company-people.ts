import type { DbTransaction } from '@raylinea/db/studio';
import type { Capability, Rights } from '@raylinea/domain';
import type { SQL } from 'drizzle-orm';

/**
 * How the product says what its people may do. Raylinea keeps roles; the separate studio keeps what a
 * product's card says. Shared code asks here and names neither table.
 */
export interface CompanyPeople {
  /** What an ACTIVE member may do; `null` for one who is not, and for no one. */
  rightsOf(tx: DbTransaction, tenantId: string, userId: string): Promise<Rights | null>;
  /** Over a row of `tenant_membership`: whether that person holds `capability`. */
  holds(capability: Capability): SQL;
  /** Over a row of `tenant_membership`: whether that person answers for the company. */
  isOwner(): SQL;
}

let people: CompanyPeople | null = null;

/** The app puts its own here when the server starts. */
export function attachCompanyPeople(given: CompanyPeople): void {
  people = given;
}

export function companyPeople(): CompanyPeople {
  if (people === null) throw new Error('nobody says what people may do: attach company people');
  return people;
}
