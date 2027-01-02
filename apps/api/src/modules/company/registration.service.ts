import { HttpStatus, Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { CompanyRegistration, NewRegistration, RegistrationChange } from '@raylinea/contracts';
import {
  changesBetween,
  checkRegistration,
  dayAfter,
  dayAt,
  type EventType,
  REGISTRATION_NOTICE_DAYS,
  type Registration,
} from '@raylinea/domain';
import { type Actor, systemActor } from '../../common/auth/actor';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { rightHolders } from '../../common/db/right-holders';
import { firstVersion, nextVersion, refuseStale } from '../../common/db/versions';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { NoticeRules } from '../../common/notices/notice-rules';
import { readProfile } from '../auth/auth.public';
import { MarketPackService } from '../market/market.public';
import { CompanyAdminRepository } from './company.admin.repository';
import { lockProfile } from './company.repository';
import {
  addRegistration,
  changeRegistration,
  listRegistrations,
  lockRegistration,
  type RegistrationRow,
  removeRegistration,
  takeEnding,
} from './registration.repository';

/** More than any company has; it only stops a runaway script. */
const MOST = 200;

/** The fields that the log compares. */
const saidOf = ({ type, number, region, issuer, validUntil }: Registration) => ({
  registration: type,
  number,
  region,
  issuer,
  validUntil,
});

/** The licences and entries of a company: which, where, until when. */
@Injectable()
export class RegistrationService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(CompanyAdminRepository) private readonly companies: CompanyAdminRepository,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
  ) {}

  onModuleInit(): void {
    this.clock.register({
      name: 'company.registrationEnds',
      every: 'day',
      due: (now) => this.companies.withEndingRegistration(lastDayToTell(now)),
      run: (companyId, now) => this.tell(companyId, now),
    });
    this.notices.register({
      name: 'company.registrationEnding',
      kind: 'company.registrationEnding',
      types: ['company.registrationEnding'],
      to: ({ tenantId }, tx) => rightHolders(tx, tenantId, 'company.numbers'),
    });
  }

  list(actor: Actor): Promise<CompanyRegistration[]> {
    return this.db.read(actor.companyId, async (tx) =>
      (await listRegistrations(tx, actor.companyId)).map(wire),
    );
  }

  async add(actor: Actor, sent: NewRegistration): Promise<CompanyRegistration> {
    const { companyId } = actor;
    const value = await this.checked(actor, {
      type: sent.type,
      number: sent.number,
      region: sent.region ?? null,
      issuer: sent.issuer ?? null,
      validUntil: sent.validUntil ?? null,
    });
    return this.db.write(companyId, async (tx) => {
      // Two sends of one form take turns here, and the second finds what the first made.
      await lockProfile(tx, companyId);
      const all = await listRegistrations(tx, companyId);
      const same = all.find(
        ({ type, number, region }) =>
          type === value.type && number === value.number && region === value.region,
      );
      if (same !== undefined) return wire(same);
      if (all.length >= MOST) return refuse('TOO_MANY', 'There is no room for one more.');
      const row = await addRegistration(tx, {
        tenantId: companyId,
        ...value,
        ...firstVersion(actor),
      });
      await this.note(tx, actor, 'company.registrationAdded', changesBetween({}, saidOf(row)));
      return wire(row);
    });
  }

  async change(
    actor: Actor,
    id: string,
    { version, ...sent }: RegistrationChange,
  ): Promise<CompanyRegistration> {
    const { companyId } = actor;
    const pack = await this.packOf(actor);
    return this.db.write(companyId, async (tx) => {
      const before = await lockRegistration(tx, companyId, id);
      await refuseStale(tx, companyId, before, version);
      const value = checkedBy(pack, {
        type: before.type,
        number: sent.number ?? before.number,
        region: sent.region === undefined ? before.region : sent.region,
        issuer: sent.issuer === undefined ? before.issuer : sent.issuer,
        validUntil: sent.validUntil === undefined ? before.validUntil : sent.validUntil,
      });
      const changes = changesBetween(saidOf(before), saidOf(value));
      if (Object.keys(changes).length === 0) return wire(before);
      const row = await changeRegistration(tx, companyId, id, {
        ...value,
        ...nextVersion(before, actor),
      });
      await this.note(tx, actor, 'company.registrationChanged', changes, { type: row.type });
      return wire(row);
    });
  }

  async remove(actor: Actor, id: string): Promise<void> {
    const { companyId } = actor;
    await this.db.write(companyId, async (tx) => {
      const before = await lockRegistration(tx, companyId, id);
      await removeRegistration(tx, companyId, id);
      await this.note(tx, actor, 'company.registrationRemoved', {
        number: { from: before.number, to: null },
        region: { from: before.region, to: null },
      });
    });
  }

  /** One line for each, weeks before its last day; a renewed one is told of again. */
  private async tell(companyId: string, now: Date): Promise<void> {
    const upTo = lastDayToTell(now);
    await this.db.write(companyId, async (tx) => {
      const { brandName, timeZone } = await readProfile(tx, companyId);
      const today = dayAt({ timeZone }, now);
      for (const { type, number, region, validUntil } of await takeEnding(tx, companyId, upTo)) {
        if (validUntil === null || validUntil < today) continue;
        await recordEvent(tx, systemActor(companyId), {
          type: 'company.registrationEnding',
          subject: { id: companyId, label: brandName },
          facts: { registration: type, number, region, day: validUntil },
        });
      }
    });
  }

  private async packOf({ marketCode }: Actor) {
    const market = await this.markets.packOf(marketCode);
    return market?.pack ?? refuse('MARKET_UNKNOWN', 'The product does not work there yet.');
  }

  private async checked(actor: Actor, typed: Registration): Promise<Registration> {
    return checkedBy(await this.packOf(actor), typed);
  }

  private async note(
    tx: CompanyTx,
    actor: Actor,
    type: Extract<EventType, `company.registration${string}`>,
    changes: Parameters<typeof recordEvent>[2]['changes'],
    facts: Parameters<typeof recordEvent>[2]['facts'] = {},
  ): Promise<void> {
    const { brandName } = await readProfile(tx, actor.companyId);
    await recordEvent(tx, actor, {
      type,
      subject: { id: actor.companyId, label: brandName },
      changes,
      facts,
    });
  }
}

const lastDayToTell = (now: Date) =>
  dayAfter(dayAt({ timeZone: 'UTC' }, now), REGISTRATION_NOTICE_DAYS);

type Pack = NonNullable<Awaited<ReturnType<MarketPackService['packOf']>>>['pack'];

function checkedBy({ identity, address }: Pack, typed: Registration): Registration {
  const { value, problems } = checkRegistration(identity.registrations, address.regions, typed);
  if (problems.length === 0) return value;
  throw new ContractException(
    'VALIDATION_FAILED',
    'Some fields need attention.',
    HttpStatus.BAD_REQUEST,
    problems.map(({ field, reason }) => ({ path: field, issue: reason })),
  );
}

const wire = (row: RegistrationRow): CompanyRegistration => ({
  id: row.id,
  type: row.type,
  number: row.number,
  region: row.region,
  issuer: row.issuer,
  validUntil: row.validUntil,
  version: row.version,
});
