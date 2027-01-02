import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb } from '../../common/db/company-db';
import { companySelf, countryOf } from '../../common/db/company-self.repository';
import { PlaceService } from '../place/place.public';
import { CustomerAdminRepository } from './customer.admin.repository';
import { placeSites, unplacedTowns } from './site-pin.repository';

const DAY_MS = 86_400_000;
/** A town that the map does not know is asked for again when its address changes. */
const TRIED_FOR_DAYS = 2;
/** The service is free and for all: a long list of towns goes out over some minutes. */
const TOWNS_AT_ONCE = 20;

/**
 * A house that came with a town and no point stands on the map at its town, and the map says so. It is
 * looked up after the save, so nobody waits for it, and once for all houses of a town.
 */
@Injectable()
export class SitePins implements OnModuleInit {
  private readonly unknown = new Set<string>();

  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(CustomerAdminRepository) private readonly all: CustomerAdminRepository,
    @Inject(PlaceService) private readonly places: PlaceService,
  ) {}

  onModuleInit(): void {
    if (!this.places.isSet) return;
    this.clock.register({
      name: 'site.place',
      every: 'minute',
      due: (now) => this.all.withUnplaced(sinceOf(now)),
      run: (companyId, now) => this.place(companyId, now),
    });
  }

  private async place(companyId: string, now: Date): Promise<void> {
    const { self, towns } = await this.db.read(companyId, async (tx) => ({
      self: await companySelf(tx, companyId),
      towns: await unplacedTowns(tx, companyId, sinceOf(now)),
    }));
    const keyOf = (town: string) => `${countryOf(self)} ${town}`;
    const open = [...towns].filter(([town]) => !this.unknown.has(keyOf(town)));
    for (const [town, ids] of open.slice(0, TOWNS_AT_ONCE)) {
      const { state, items } = await this.places.search(self, town, null);
      // It does not answer now: the next minute asks again.
      if (state !== 'there') return;
      const [first] = items;
      if (first === undefined) {
        this.unknown.add(keyOf(town));
        continue;
      }
      const { latitude, longitude } = first;
      const pinKind = /\d/.test(town) ? 'postCode' : 'town';
      await this.db.write(companyId, (tx) =>
        placeSites(tx, companyId, ids, { latitude, longitude, pinKind }),
      );
    }
  }
}

const sinceOf = (now: Date) => new Date(+now - TRIED_FOR_DAYS * DAY_MS);
