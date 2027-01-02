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
  dayAt,
  deviceNameOf,
  type EventType,
  formatClockAt,
  instantOf,
  isEventType,
  LOG_FILE_LINES_MAX,
  type PlainValue,
  packOnTenantTime,
  provenFrom,
  type Right,
  withoutMoney,
} from '@raylinea/domain';
import { createTranslator } from '@raylinea/i18n';
import type { Actor } from '../../common/auth/actor';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb } from '../../common/db/company-db';
import { recordEvent } from '../../common/events/event.repository';
import { csvOf } from '../../common/files/csv';
import { Subjects } from '../../common/subjects/subjects';
import { MarketPackService } from '../market/market.public';
import { EventAdminRepository } from './event.admin.repository';
import { type EventRow, readLog, readLogPortion, readTimeline } from './event.repository';

/** Their history says who signed in from where, so it is the log's and not everybody's. */
const LOG_ONLY: readonly string[] = ['company', 'member', 'role', 'invitation', 'session'];

const PORTION = 1_000;

function timelineWire(row: EventRow, reader: ReadonlySet<Right>): TimelineEvent {
  const changes = withoutMoney(row.changes, reader);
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
    changes: Object.entries(changes).map(([field, { from, to }]) => ({ field, from, to })),
    facts: withoutMoney(row.facts, reader),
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

/** The fields that hold names of ours, and the words of those names. */
const WORDS_OF: Readonly<Record<string, string | undefined>> = {
  role: 'role',
  rights: 'right',
  hiddenPages: 'page',
};

/** A list or an address is its words in a row: a table has no room for more. */
const plain = (value: PlainValue): string => {
  if (value === null) return '';
  return typeof value === 'object'
    ? Object.values(value)
        .map((each) => plain(each))
        .join(', ')
    : String(value);
};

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
    const write = await this.writerFor(actor);
    const lines: string[][] = [];
    await this.db.write(companyId, async (tx) => {
      let last: EventRow | null = null;
      while (lines.length < LOG_FILE_LINES_MAX) {
        const portion: EventRow[] = await readLogPortion(tx, actor, filter, last, PORTION);
        for (const row of portion) lines.push(write.line(row));
        last = portion.at(-1) ?? null;
        if (portion.length < PORTION) break;
      }
      const count = lines.length;
      if (count >= LOG_FILE_LINES_MAX) lines.push([write.end]);
      await recordEvent(tx, actor, {
        type: 'log.exported',
        subject: { id: companyId, label: null },
        facts: { count },
      });
    });
    return { name: write.name, csv: csvOf([write.head, ...lines]) };
  }

  private async writerFor(actor: Actor) {
    const market = await this.markets.packOf(actor.marketCode);
    if (market === null) throw new Error(`no pack is published for ${actor.marketCode}`);
    const pack = packOnTenantTime(market.pack.formats, actor.timeZone);
    const { t } = await createTranslator(actor.language, pack);
    // A newer release's event or field has no word here yet: its own name stands in.
    const word = (name: string, fallback: string) => {
      const said = t(name as `event.${EventType}`);
      return said === name ? fallback : said;
    };
    const said = (field: string, value: PlainValue) => {
      const area = WORDS_OF[field];
      if (area === undefined) return plain(value);
      const names = Array.isArray(value) ? value : [value];
      return names.map((name) => word(`${area}.${plain(name)}`, plain(name))).join(', ');
    };
    const deviceWords = (userAgent: string) => {
      const { browser, system } = deviceNameOf(userAgent);
      if (browser !== null && system !== null) return t('me.deviceOn', { browser, system });
      return browser ?? system ?? t('me.deviceUnknown');
    };
    return {
      name: `${t('log.file', { day: dayAt(pack, Date.now()) })}.csv`,
      end: t('log.fileEnds', { count: LOG_FILE_LINES_MAX }),
      head: [
        t('log.when'),
        t('log.who'),
        t('log.role'),
        t('log.as'),
        t('log.what'),
        t('log.record'),
        t('log.changes'),
        t('log.address'),
        t('log.device'),
      ],
      line: (row: EventRow) => {
        const { changes } = timelineWire(row, actor.rights);
        return [
          `${dayAt(pack, row.at)} ${formatClockAt(pack, row.at.toISOString())}`,
          row.actingName ?? row.actorName ?? (row.actorKind === 'system' ? t('log.system') : ''),
          row.actorRole === null ? '' : word(`role.${row.actorRole}`, row.actorRole),
          row.actingName === null ? '' : (row.actorName ?? ''),
          isEventType(row.type) ? word(`event.${row.type}`, row.type) : row.type,
          said(row.subjectKind, row.subjectLabel),
          changes
            .map(({ field, from, to }) =>
              t('log.change', {
                field: word(`field.${field}`, field),
                from: said(field, from),
                to: said(field, to),
              }),
            )
            .join('; '),
          row.address ?? '',
          row.device === null ? '' : deviceWords(row.device),
        ];
      },
    };
  }
}
