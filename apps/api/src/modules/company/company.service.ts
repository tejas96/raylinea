import { HttpStatus, Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { CompanyChange, CompanyProfile } from '@raylinea/contracts';
import {
  changesBetween,
  companyPack,
  DELETION_WAIT_MS,
  dayAt,
  isTypedName,
  type MarketPack,
  type MeasurementSystem,
  type OwnRules,
  type PlainValue,
  servesRules,
  startZone,
} from '@raylinea/domain';
import type { Actor, SignedIn } from '../../common/auth/actor';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { hasNumbers } from '../../common/db/number-series.repository';
import { memberNames, nextVersion, refuseStale } from '../../common/db/versions';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { FactSources } from '../../common/facts/fact-sources';
import { NoticeRules } from '../../common/notices/notice-rules';
import { Subjects } from '../../common/subjects/subjects';
import { AccountsAdminRepository, readProfile, SessionsAdminRepository } from '../auth/auth.public';
import { FileService, hangFile } from '../file/file.public';
import { MarketPackService } from '../market/market.public';
import { type ChosenMarket, CompanyAdminRepository } from './company.admin.repository';
import { companyFacts } from './company.facts';
import { activeMemberIds, changeProfile, lockProfile, type ProfileRow } from './company.repository';
import {
  answersFor,
  isNumberField,
  loggedChanges,
  shownNumbers,
  storedFields,
} from './company.rules';

/** As the owner sends it. `own` and the units count under the general pack alone. */
interface MarketChoice {
  readonly marketCode: string;
  readonly own?: OwnRules;
  readonly measurementSystem?: MeasurementSystem;
}

interface NewCompany extends MarketChoice {
  readonly name: string;
  /** Of the founder's device. */
  readonly timeZone?: string;
}

@Injectable()
export class CompanyService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(CompanyAdminRepository) private readonly companies: CompanyAdminRepository,
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(SessionsAdminRepository) private readonly sessions: SessionsAdminRepository,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
    @Inject(FileService) private readonly files: FileService,
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
    @Inject(FactSources) private readonly facts: FactSources,
  ) {}

  onModuleInit(): void {
    this.subjects.register({
      name: 'company',
      read: async (tx, { companyId }, ids) =>
        ids.includes(companyId)
          ? [{ id: companyId, label: (await readProfile(tx, companyId)).brandName }]
          : [],
    });
    this.facts.register({ name: 'company', read: companyFacts });
    this.notices.register({
      name: 'company.deletionAsked',
      kind: 'company.deletionAsked',
      types: ['company.deletionAsked'],
      to: ({ tenantId }, tx) => activeMemberIds(tx, tenantId),
    });
    this.clock.register({
      name: 'company.erase',
      every: 'hour',
      due: (now) => this.companies.dueForDeletion(now),
      run: async (companyId, now) => {
        await this.companies.erase(companyId, now, () => this.files.removeAll(companyId));
      },
    });
  }

  async create(signedIn: SignedIn, { name, timeZone, ...choice }: NewCompany): Promise<void> {
    const market = await this.chosen(choice);
    const person = await this.accounts.byId(signedIn.personId);
    if (person === null) throw new Error('a session has no person');
    const start = { name, timeZone: startZone(market.pack.formats, timeZone) };
    const made = await this.companies.create(person, start, market, signedIn.trace);
    this.db.start(made.outboxIds);
    await this.sessions.enter(signedIn.sessionId, made.companyId);
  }

  async read(actor: Actor): Promise<CompanyProfile> {
    const pack = await this.markets.packFor(actor);
    return this.db.read(actor.companyId, async (tx) =>
      this.wire(tx, actor, pack, await readProfile(tx, actor.companyId)),
    );
  }

  async change(actor: Actor, sent: CompanyChange): Promise<CompanyProfile> {
    const { companyId } = actor;
    const { version, ...fields } = sent;
    refuseOthersFields(actor, Object.keys(fields));
    // The log watches the admins too, so they do not say how soon it forgets.
    if (sent.logDays !== undefined && !actor.isOwner) {
      refuse('OWNER_ONLY', 'Only the owner says how long the log is kept.');
    }
    const pack = await this.markets.packFor(actor);
    const values = storedFields(pack, fields);
    return this.db.write(companyId, async (tx) => {
      const before = await lockProfile(tx, companyId);
      await refuseStale(tx, companyId, before, version);
      const answered = values.answeredDoubts ?? before.answeredDoubts;
      if (values.address || values.taxRegistrations || values.companyNumbers) {
        values.answeredDoubts = answersFor(pack, { ...before, ...withoutNone(values) }, answered);
      }
      const { logoFileId } = values;
      if (logoFileId != null && logoFileId !== before.logoFileId) {
        const subject = { kind: 'company', id: companyId } as const;
        await hangFile(tx, companyId, {
          fileId: logoFileId,
          kind: 'logo',
          subject,
          by: actor.memberId,
        });
      }
      const changes = changesBetween(
        before as unknown as Record<string, PlainValue>,
        values as Record<string, PlainValue | undefined>,
      );
      if (Object.keys(changes).length === 0) return this.wire(tx, actor, pack, before);
      const after = await changeProfile(tx, companyId, {
        ...values,
        ...nextVersion(before, actor),
      });
      await recordEvent(tx, actor, {
        type: 'company.changed',
        subject: { id: companyId, label: after.brandName },
        changes: loggedChanges(changes),
      });
      return this.wire(tx, actor, pack, after);
    });
  }

  async changeMarket(actor: Actor, choice: MarketChoice): Promise<CompanyProfile> {
    const market = await this.chosen(choice);
    const outboxIds = await this.companies.changeMarket(actor, market);
    if (outboxIds === null) {
      return refuse('MARKET_FIXED', 'A paper has a number already, so the country stays.');
    }
    this.db.start(outboxIds);
    const { pack, own } = market;
    const currencyCode = pack.formats.currency;
    return this.read({ ...actor, marketCode: pack.market, own, currencyCode });
  }

  async askDeletion(actor: Actor, typedName: string): Promise<{ deletesAt: string }> {
    const { companyId } = actor;
    const deleteAfter = await this.db.write(companyId, async (tx) => {
      const before = await lockProfile(tx, companyId);
      if (!isTypedName(typedName, before.brandName)) {
        return refuse('NAME_DIFFERS', 'This is not the name of the company.');
      }
      // Asked twice, it still ends on the day that the first time said.
      if (before.deleteAfter !== null) return before.deleteAfter;
      const at = new Date(Date.now() + DELETION_WAIT_MS);
      await changeProfile(tx, companyId, { deleteAfter: at, ...nextVersion(before, actor) });
      await recordEvent(tx, actor, {
        type: 'company.deletionAsked',
        subject: { id: companyId, label: before.brandName },
        facts: { day: dayAt(actor, at) },
      });
      return at;
    });
    return { deletesAt: deleteAfter.toISOString() };
  }

  async cancelDeletion(actor: Actor): Promise<void> {
    const { companyId } = actor;
    await this.db.write(companyId, async (tx) => {
      const before = await lockProfile(tx, companyId);
      if (before.deleteAfter === null) return;
      // From that day on the job may have begun to take the files away.
      if (before.deleteAfter.getTime() <= Date.now()) {
        return refuse('TOO_LATE', 'The waiting time is over, and the company is being deleted.');
      }
      await changeProfile(tx, companyId, { deleteAfter: null, ...nextVersion(before, actor) });
      await recordEvent(tx, actor, {
        type: 'company.deletionCancelled',
        subject: { id: companyId, label: before.brandName },
      });
    });
  }

  /** The market as this company will read it, or a refusal of one that the product does not know. */
  private async chosen(choice: MarketChoice): Promise<ChosenMarket> {
    const { marketCode, own = null, measurementSystem } = choice;
    const market = await this.markets.packOf(marketCode);
    const isGeneral = market?.pack.formats.isGeneral === true;
    if (market === null || (isGeneral && (own === null || !servesRules(market.pack, own)))) {
      return refuse('MARKET_UNKNOWN', 'The product does not work there yet.');
    }
    if (!isGeneral) return { pack: market.pack, own: null };
    const pack = companyPack(market.pack, own);
    const formats = { ...pack.formats, ...(measurementSystem && { measurementSystem }) };
    return { pack: { ...pack, formats }, own };
  }

  private async wire(
    tx: CompanyTx,
    actor: Actor,
    pack: MarketPack,
    row: ProfileRow,
  ): Promise<CompanyProfile> {
    const maySeeAll = actor.rights.has('company.numbers');
    const names = await memberNames(tx, actor.companyId, [row.updatedBy]);
    return {
      id: actor.companyId,
      brandName: row.brandName,
      legalName: row.legalName,
      about: row.about,
      colour: row.colour,
      logoFileId: row.logoFileId,
      address: row.address,
      taxRegistrations: row.taxRegistrations,
      companyNumbers: maySeeAll ? row.companyNumbers : shownNumbers(pack, row.companyNumbers),
      hasNoTaxNumber: row.hasNoTaxNumber,
      answeredDoubts: maySeeAll ? row.answeredDoubts : [],
      phoneE164: row.phoneE164,
      email: row.email,
      website: row.website,
      timeZone: row.timeZone,
      measurementSystem: row.measurementSystem,
      deviceLimit: row.deviceLimit,
      logDays: row.logDays,
      moneyYearStartMonth: row.moneyYearStartMonth ?? pack.tax.fiscalYearStartMonth,
      marketCode: actor.marketCode,
      currencyCode: actor.currencyCode,
      countryCode: actor.own?.countryCode ?? null,
      taxName: row.taxName,
      taxRate: row.taxRate,
      dateForm: row.dateForm,
      canChangeMarket: !(await hasNumbers(tx, actor.companyId)),
      deletesAt: row.deleteAfter?.toISOString() ?? null,
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
      updatedByName: names.get(row.updatedBy ?? '') ?? null,
    };
  }
}

/** The numbers have a right of their own, so a route for both looks at what is really sent. */
function refuseOthersFields({ rights }: Actor, fields: readonly string[]): void {
  const needs = fields.map((field) => (isNumberField(field) ? 'company.numbers' : 'company.edit'));
  const right = needs.find((need) => !rights.has(need));
  if (right === undefined) return;
  throw new ContractException(
    'FORBIDDEN',
    'Your role does not allow this.',
    HttpStatus.FORBIDDEN,
    undefined,
    { right },
  );
}

const withoutNone = <Fields extends object>(fields: Fields) =>
  Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined),
  ) as Partial<Fields>;
