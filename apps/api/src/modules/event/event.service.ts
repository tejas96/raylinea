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
  type EventFacts,
  type EventType,
  formatClockAt,
  isEventType,
  type PlainValue,
  packOnTenantTime,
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
/** More rows than any spreadsheet is read with; a narrower filter gets the rest. */
const ROWS_MAX = 50_000;

/** A field that holds money ends with this, in every module, so that it can be kept from some eyes. */
const MONEY = /Amount$/;

const withoutMoney = <Value>(kept: Readonly<Record<string, Value>>) =>
  Object.fromEntries(Object.entries(kept).filter(([name]) => !MONEY.test(name)));

function timelineWire(row: EventRow, seesMoney: boolean): TimelineEvent {
  const changes = seesMoney ? row.changes : withoutMoney(row.changes);
  const facts: EventFacts = seesMoney ? row.facts : withoutMoney(row.facts);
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
    facts,
  };
}

function logWire(row: EventRow, seesMoney: boolean): LogEntry {
  return {
    ...timelineWire(row, seesMoney),
    address: row.address,
    device: row.device,
    requestId: row.requestId,
  };
}

const plain = (value: PlainValue) =>
  value === null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);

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
      run: (companyId, now) => this.all.clear(companyId, now),
    });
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
      const seesMoney = actor.rights.has('money.see');
      return { items: rows.map((row) => timelineWire(row, seesMoney)), totalCount };
    });
  }

  log(actor: Actor, filter: LogFilter & PaginationQuery): Promise<Paginated<LogEntry>> {
    return this.db.read(actor.companyId, async (tx) => {
      const { rows, totalCount } = await readLog(tx, actor, filter);
      const seesMoney = actor.rights.has('money.see');
      return { items: rows.map((row) => logWire(row, seesMoney)), totalCount };
    });
  }

  /** The same lines in the reader's own words, as a spreadsheet opens them. That it was done is logged. */
  async exportLog(actor: Actor, filter: LogFilter): Promise<{ name: string; csv: string }> {
    const { companyId } = actor;
    const write = await this.writerFor(actor);
    const lines: string[][] = [];
    await this.db.write(companyId, async (tx) => {
      let last: EventRow | null = null;
      while (lines.length < ROWS_MAX) {
        const portion: EventRow[] = await readLogPortion(tx, actor, filter, last, PORTION);
        for (const row of portion) lines.push(write.line(row));
        last = portion.at(-1) ?? null;
        if (portion.length < PORTION) break;
      }
      await recordEvent(tx, actor, {
        type: 'log.exported',
        subject: { id: companyId, label: null },
        facts: { count: lines.length },
      });
    });
    return { name: write.name, csv: csvOf([write.head, ...lines]) };
  }

  private async writerFor(actor: Actor) {
    const market = await this.markets.packOf(actor.marketCode);
    if (market === null) throw new Error(`no pack is published for ${actor.marketCode}`);
    const pack = packOnTenantTime(market.pack.formats, actor.timeZone);
    const { t } = await createTranslator(actor.language, pack);
    const seesMoney = actor.rights.has('money.see');
    // A newer release's event or field has no word here yet: its own name stands in.
    const word = (name: string, fallback: string) => {
      const said = t(name as `event.${EventType}`);
      return said === name ? fallback : said;
    };
    return {
      name: `${t('log.file', { day: dayAt(pack, Date.now()) })}.csv`,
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
        const { changes } = timelineWire(row, seesMoney);
        return [
          `${dayAt(pack, row.at)} ${formatClockAt(pack, row.at.toISOString())}`,
          row.actingName ?? row.actorName ?? (row.actorKind === 'system' ? t('log.system') : ''),
          row.actorRole === null ? '' : word(`role.${row.actorRole}`, row.actorRole),
          row.actingName === null ? '' : (row.actorName ?? ''),
          isEventType(row.type) ? word(`event.${row.type}`, row.type) : row.type,
          row.subjectLabel ?? '',
          changes
            .map(({ field, from, to }) =>
              t('log.change', {
                field: word(`field.${field}`, field),
                from: plain(from),
                to: plain(to),
              }),
            )
            .join('; '),
          row.address ?? '',
          row.device ?? '',
        ];
      },
    };
  }
}
