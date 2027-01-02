import { Inject, Injectable, NotFoundException, type OnModuleInit } from '@nestjs/common';
import type {
  ActorKind,
  LogEntry,
  LogFilter,
  Paginated,
  PaginationQuery,
  TimelineEvent,
} from '@raylinea/contracts';
import {
  csvOf,
  dayAt,
  type EventFacts,
  instantOf,
  LOG_FILE_LINES_MAX,
  packOnTenantTime,
  provenFrom,
  type Right,
  withoutIdentity,
  withoutMoney,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { memberNames } from '../../common/db/versions';
import { recordEvent } from '../../common/events/event.repository';
import { Subjects } from '../../common/subjects/subjects';
import { readProfile } from '../auth/auth.public';
import { MarketPackService } from '../market/market.public';
import { EventAdminRepository } from './event.admin.repository';
import { type EventRow, readLog, readLogPortion, readTimeline } from './event.repository';
import { logFileFor } from './log-file';

/** Their history says who signed in from where, so it is the log's and not everybody's. */
const LOG_ONLY: readonly string[] = ['company', 'member', 'role', 'invitation', 'session'];

const PORTION = 1_000;

function timelineWire(stored: EventRow, reader: ReadonlySet<Right>): TimelineEvent {
  const row = seen(stored, reader);
  return {
    id: row.id,
    at: row.at.toISOString(),
    type: row.type,
    subject: { kind: row.subjectKind, id: row.subjectId, label: row.subjectLabel },
    actor: {
      kind: row.actorKind as ActorKind,
      id: row.actorId,
      name: row.actorName,
      role: row.actorRole,
    },
    actingName: row.actingName,
    changes: Object.entries(row.changes).map(([field, { from, to }]) => ({ field, from, to })),
    facts: row.facts,
  };
}

function logWire(row: EventRow, reader: ReadonlySet<Right>): LogEntry {
  return {
    ...timelineWire(row, reader),
    address: row.address,
    device: row.device,
    requestId: row.requestId,
  };
}

/** What the reader of the log may see of a line: no amount without the right, no number of a person. */
const seen = (row: EventRow, reader: ReadonlySet<Right>): EventRow => ({
  ...row,
  changes: withoutIdentity(withoutMoney(row.changes, reader)),
  facts: withoutMoney(row.facts, reader),
});

/** What happened: one record's history, and the whole log for who may see it. */
@Injectable()
export class EventService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(EventAdminRepository) private readonly all: EventAdminRepository,
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
  ) {}

  onModuleInit(): void {
    this.clock.register({
      name: 'log.clear',
      every: 'day',
      due: (now) => this.all.withOld(now),
      run: async (companyId, now) =>
        this.all.clear(companyId, now, await this.provenSince(companyId, now)),
    });
  }

  /** From here on a line about money or a paper stays, whatever the company chose. */
  private async provenSince(companyId: string, now: Date): Promise<Date> {
    const { marketCode, timeZone, moneyYearStartMonth } = await this.all.companyOf(companyId);
    const market = await this.markets.packOf(marketCode);
    // Without the country's rule nothing is thrown away that it could ask for.
    if (market === null) return new Date(0);
    const { company, tax } = market.pack;
    const opens = moneyYearStartMonth ?? tax.fiscalYearStartMonth;
    const day = provenFrom(company.logTime, dayAt({ timeZone }, now), opens);
    return new Date(instantOf({ timeZone }, day, 0));
  }

  timeline(
    actor: Actor,
    subject: { readonly kind: string; readonly id: string },
    query: PaginationQuery,
  ): Promise<Paginated<TimelineEvent>> {
    return this.db.read(actor.companyId, async (tx) => {
      const isHidden = LOG_ONLY.includes(subject.kind) && !actor.rights.has('log.see');
      if (isHidden || (await this.subjects.one(tx, actor, subject)) === null) {
        throw new NotFoundException('There is no such record.');
      }
      const { rows, totalCount } = await readTimeline(tx, actor.companyId, subject, query);
      return { items: rows.map((row) => timelineWire(row, actor.rights)), totalCount };
    });
  }

  log(actor: Actor, filter: LogFilter & PaginationQuery): Promise<Paginated<LogEntry>> {
    return this.db.read(actor.companyId, async (tx) => {
      const { rows, totalCount } = await readLog(tx, actor, filter);
      return { items: rows.map((row) => logWire(row, actor.rights)), totalCount };
    });
  }

  /** The same lines in the reader's own words, as a spreadsheet opens them. That it was done is logged. */
  async exportLog(actor: Actor, filter: LogFilter): Promise<{ name: string; csv: string }> {
    const { companyId } = actor;
    const market = await this.markets.packOf(actor.marketCode);
    if (market === null) throw new Error(`no pack is published for ${actor.marketCode}`);
    const formats = packOnTenantTime(market.pack.formats, actor.timeZone);
    const file = await logFileFor(actor, { ...market.pack, formats });
    const lines: string[][] = [];
    let record: string | null = null;
    await this.db.write(companyId, async (tx) => {
      const { brandName: company } = await readProfile(tx, companyId);
      let last: EventRow | null = null;
      while (lines.length < LOG_FILE_LINES_MAX) {
        const portion: EventRow[] = await readLogPortion(tx, actor, filter, last, PORTION);
        for (const row of portion) lines.push(file.line(seen(row, actor.rights)));
        record ??= portion[0]?.subjectLabel ?? null;
        last = portion.at(-1) ?? null;
        if (portion.length < PORTION) break;
      }
      const count = lines.length;
      if (count >= LOG_FILE_LINES_MAX) lines.push([file.end]);
      await recordEvent(tx, actor, {
        type: 'log.exported',
        subject: { id: companyId, label: company },
        facts: { count, ...(await this.filterFacts(tx, actor, filter, record)) },
      });
    });
    return { name: file.name, csv: csvOf([file.head, ...lines]) };
  }

  /** Which lines somebody took along, by the names that the log has for them. */
  private async filterFacts(
    tx: CompanyTx,
    actor: Actor,
    filter: LogFilter,
    record: string | null,
  ): Promise<EventFacts> {
    const { memberId, subjectId, area, action, from, to, search } = filter;
    const names = await memberNames(tx, actor.companyId, [memberId ?? null]);
    const facts = {
      person: memberId === undefined ? undefined : (names.get(memberId) ?? null),
      record: subjectId === undefined ? undefined : record,
      ...{ area, action, from, to, search },
    };
    return Object.fromEntries(
      Object.entries(facts).flatMap(([name, value]) =>
        value === undefined || value === '' ? [] : [[name, value]],
      ),
    );
  }
}
