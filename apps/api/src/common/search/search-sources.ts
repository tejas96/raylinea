import { Injectable } from '@nestjs/common';
import type { Found } from '@raylinea/contracts';
import type { Actor } from '../auth/actor';
import type { CompanyTx } from '../db/company-db';
import { Registry } from '../registry';

/** One kind of record that the search box finds. */
export interface SearchSource {
  readonly name: string;
  /** Only what the actor may see, the best first, at most `limit`. */
  find(tx: CompanyTx, actor: Actor, text: string, limit: number): Promise<readonly Found[]>;
}

/** A module registers its source in `onModuleInit`. */
@Injectable()
export class SearchSources extends Registry<SearchSource> {}
