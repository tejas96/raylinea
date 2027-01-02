import { Injectable } from '@nestjs/common';
import type { KeptData } from '@raylinea/contracts';
import type { CompanyTx } from '../db/company-db';
import { Registry } from '../registry';

/** What one part of the product keeps of a customer as a person: the law lets them see it, take it and end it. */
export interface PersonalDataSource {
  readonly name: string;
  /** How much there is, and what has to stay after the rest is gone. */
  kept(tx: CompanyTx, companyId: string, customerId: string): Promise<KeptData['items']>;
  /** All of it, by plain names, for the file that the person gets. */
  take(
    tx: CompanyTx,
    companyId: string,
    customerId: string,
  ): Promise<Readonly<Record<string, unknown>>>;
  /** Ends it for good and answers with the files whose bytes go too. Sums that name nobody may stay. */
  clear(tx: CompanyTx, companyId: string, customerId: string): Promise<readonly string[]>;
}

/** A module with something about a customer registers it in `onModuleInit`. */
@Injectable()
export class PersonalData extends Registry<PersonalDataSource> {}
