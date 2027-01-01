import { Inject, Injectable } from '@nestjs/common';
import type { Found } from '@raylinea/contracts';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb } from '../../common/db/company-db';
import { SearchSources } from '../../common/search/search-sources';

/** A few of each kind: the box shows the way, the list of the kind shows all. */
const OF_EACH_KIND = 6;

@Injectable()
export class SearchService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(SearchSources) private readonly sources: SearchSources,
  ) {}

  find(actor: Actor, text: string): Promise<Found[]> {
    return this.db.read(actor.companyId, async (tx) => {
      const found: Found[] = [];
      for (const source of this.sources.all()) {
        found.push(...(await source.find(tx, actor, text, OF_EACH_KIND)));
      }
      return found;
    });
  }
}
