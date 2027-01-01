import { Inject, Injectable } from '@nestjs/common';
import type { FactBookRead } from '@raylinea/contracts';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { FactSources } from '../../common/facts/fact-sources';
import type { SubjectRef } from '../../common/subjects/subjects';

@Injectable()
export class FactService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(FactSources) private readonly sources: FactSources,
  ) {}

  read(actor: Actor, ref: SubjectRef): Promise<FactBookRead> {
    return this.db.read(actor.companyId, async (tx) => {
      const book = foundOne(
        [await this.sources.of(tx, actor, ref)].filter((each) => each !== null),
      );
      return Object.fromEntries(
        Object.entries(book).map(([name, { value, source, at }]) => [
          name,
          { value: isList(value) ? [...value] : value, source, at },
        ]),
      );
    });
  }
}

function isList(value: unknown): value is readonly string[] {
  return Array.isArray(value);
}
