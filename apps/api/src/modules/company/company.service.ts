import { HttpStatus, Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { CompanyChange, CompanyProfile } from '@raylinea/contracts';
import {
  changesBetween,
  checkTaxRegistration,
  DELETION_WAIT_MS,
  isTimeZone,
  isTypedName,
  type PlainValue,
} from '@raylinea/domain';
import type { Actor, SignedIn } from '../../common/auth/actor';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { hasNumbers } from '../../common/db/number-series.repository';
import { memberNames, nextVersion, refuseStale } from '../../common/db/versions';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { NoticeRules } from '../../common/notices/notice-rules';
import { Subjects } from '../../common/subjects/subjects';
import { AccountsAdminRepository, readProfile, SessionsAdminRepository } from '../auth/auth.public';
import { FileService, hangFile } from '../file/file.public';
import { MarketPackService } from '../market/market.public';
import { CompanyAdminRepository } from './company.admin.repository';
import { activeMemberIds, changeProfile, lockProfile, type ProfileRow } from './company.repository';

const DAY_LENGTH = 10;

/** What a person sent, without the lines left empty. */
function filled(values: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ''));
}

function wrongField(path: string, issue: string): never {
  throw new ContractException(
    'VALIDATION_FAILED',
    'Some fields need attention.',
    HttpStatus.BAD_REQUEST,
    [{ path, issue }],
  );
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
  ) {}

  onModuleInit(): void {
    this.subjects.register({
      name: 'company',
      read: async (tx, { companyId }, ids) =>
        ids.includes(companyId)
          ? [{ id: companyId, label: (await readProfile(tx, companyId)).brandName }]
          : [],
    });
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
      // The bytes first: after the rows nobody would know of them any more.
      run: async (companyId, now) => {
        await this.files.removeAll(companyId);
        await this.companies.erase(companyId, now);
      },
    });
  }

  async create(signedIn: SignedIn, name: string, marketCode: string): Promise<void> {
    const pack = await this.packOf(marketCode);
    const person = await this.accounts.byId(signedIn.personId);
    if (person === null) throw new Error('a session has no person');
    const made = await this.companies.create(person, name, pack, signedIn.trace);
    this.db.start(made.outboxIds);
    await this.sessions.enter(signedIn.sessionId, made.companyId);
  }

  read(actor: Actor): Promise<CompanyProfile> {
    return this.db.read(actor.companyId, async (tx) =>
      this.wire(tx, actor, await readProfile(tx, actor.companyId)),
    );
  }

  async change(actor: Actor, sent: CompanyChange): Promise<CompanyProfile> {
    const { companyId } = actor;
    const { version, ...fields } = sent;
    const values = {
      ...fields,
      ...(fields.address === undefined ? {} : { address: filled(fields.address) }),
      ...(fields.taxRegistrations === undefined
        ? {}
        : { taxRegistrations: await this.registrations(actor, fields.taxRegistrations) }),
    };
    if (values.timeZone !== undefined && !isTimeZone(values.timeZone)) {
      return wrongField('timeZone', 'is not a time zone');
    }
    return this.db.write(companyId, async (tx) => {
      const before = await lockProfile(tx, companyId);
      await refuseStale(tx, companyId, before, version);
      const { logoFileId } = values;
      if (logoFileId != null && logoFileId !== before.logoFileId) {
        const subject = { kind: 'company', id: companyId } as const;
        await hangFile(tx, companyId, { fileId: logoFileId, kind: 'logo', subject });
      }
      const changes = changesBetween(
        before as unknown as Record<string, PlainValue>,
        values as Record<string, PlainValue | undefined>,
      );
      if (Object.keys(changes).length === 0) return this.wire(tx, actor, before);
      const after = await changeProfile(tx, companyId, {
        ...values,
        ...nextVersion(before, actor),
      });
      await recordEvent(tx, actor, {
        type: 'company.changed',
        subject: { id: companyId, label: after.brandName },
        changes,
      });
      return this.wire(tx, actor, after);
    });
  }

  async changeMarket(actor: Actor, marketCode: string): Promise<CompanyProfile> {
    const outboxIds = await this.companies.changeMarket(actor, await this.packOf(marketCode));
    if (outboxIds === null) {
      return refuse('MARKET_FIXED', 'A paper has a number already, so the country stays.');
    }
    this.db.start(outboxIds);
    const { pack } = (await this.markets.packOf(marketCode)) ?? {};
    return this.read({
      ...actor,
      marketCode,
      currencyCode: pack?.formats.currency ?? actor.currencyCode,
    });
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
        facts: { day: at.toISOString().slice(0, DAY_LENGTH) },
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
      await changeProfile(tx, companyId, { deleteAfter: null, ...nextVersion(before, actor) });
      await recordEvent(tx, actor, {
        type: 'company.deletionCancelled',
        subject: { id: companyId, label: before.brandName },
      });
    });
  }

  private async packOf(marketCode: string) {
    const market = await this.markets.packOf(marketCode);
    return market?.pack ?? refuse('MARKET_UNKNOWN', 'The product does not work there yet.');
  }

  /** Each number as the market's own tax office writes it. */
  private async registrations(actor: Actor, sent: Readonly<Record<string, string>>) {
    const pack = await this.packOf(actor.marketCode);
    const given = filled(sent);
    for (const [type, value] of Object.entries(given)) {
      const checked = checkTaxRegistration(pack.tax, type, value);
      if (!checked.ok) wrongField(`taxRegistrations.${type}`, checked.reason);
    }
    return given;
  }

  private async wire(tx: CompanyTx, actor: Actor, row: ProfileRow): Promise<CompanyProfile> {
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
      phoneE164: row.phoneE164,
      email: row.email,
      website: row.website,
      timeZone: row.timeZone,
      measurementSystem: row.measurementSystem,
      deviceLimit: row.deviceLimit,
      logDays: row.logDays,
      marketCode: actor.marketCode,
      currencyCode: actor.currencyCode,
      canChangeMarket: !(await hasNumbers(tx, actor.companyId)),
      deletesAt: row.deleteAfter?.toISOString() ?? null,
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
      updatedByName: names.get(row.updatedBy ?? '') ?? null,
    };
  }
}
