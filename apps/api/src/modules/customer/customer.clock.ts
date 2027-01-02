import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { clearingDay, dayAfter, dayAt } from '@raylinea/domain';
import { systemActor } from '../../common/auth/actor';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb } from '../../common/db/company-db';
import { companySelf } from '../../common/db/company-self.repository';
import type { StoredEvent } from '../../common/db/stored-event';
import { recordEvent } from '../../common/events/event.repository';
import { EventListeners } from '../../common/events/event-listeners';
import { PersonalData } from '../../common/personal-data/personal-data';
import { FileService } from '../file/file.public';
import { CustomerAdminRepository } from './customer.admin.repository';
import { nameOfCustomer } from './customer.repository';
import { noteCustomer } from './customer.service';
import {
  clearCustomer,
  countKept,
  countSilent,
  lastClearingWord,
  readAllOf,
  silentCustomers,
} from './customer-clearing.repository';
import { changeRequest, dueRequests } from './data-request.repository';
import { DataRequestService } from './data-request.service';
import { LeadCompanies } from './lead.company';
import { noteLead } from './lead.notes';
import { takeUnanswered } from './lead-people.repository';

/** A week is enough to answer a person, and a word each few days is enough to remember it. */
const REQUEST_AHEAD_DAYS = 7;
const REQUEST_AGAIN_DAYS = 3;
const idsIn = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((each) => typeof each === 'string') : [];

/** What comes due by itself: the first answer, a question about data, and the end of what is kept. */
@Injectable()
export class CustomerClock implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(CustomerAdminRepository) private readonly all: CustomerAdminRepository,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(PersonalData) private readonly data: PersonalData,
    @Inject(LeadCompanies) private readonly companies: LeadCompanies,
    @Inject(DataRequestService) private readonly requests: DataRequestService,
    @Inject(FileService) private readonly files: FileService,
  ) {}

  onModuleInit(): void {
    this.clock.register({
      name: 'lead.unanswered',
      every: 'minute',
      due: (now) => this.all.withUnanswered(now),
      run: (companyId, now) => this.tellUnanswered(companyId, now),
    });
    this.clock.register({
      name: 'lead.clear',
      every: 'day',
      due: () => this.all.withKeepTime(),
      run: (companyId, now) => this.clearOld(companyId, now),
    });
    this.clock.register({
      name: 'customer.dataDue',
      every: 'day',
      due: () => this.all.withOpenRequests(),
      run: (companyId, now) => this.tellDue(companyId, now),
    });
    this.listeners.register({
      name: 'customer.forget',
      types: ['customer.erased', 'lead.cleared'],
      minutes: 10,
      handle: (event) => this.forget(event),
    });
    this.data.register({
      name: 'customer',
      kept: async (tx, companyId, customerId) => {
        const { consents, ...rest } = await countKept(tx, companyId, customerId);
        return [
          ...Object.entries(rest).map(([what, count]) => ({
            what: what as keyof typeof rest,
            count,
            stays: false,
          })),
          // What they said yes or no to is the proof, and a stop must outlive them here.
          { what: 'consents' as const, count: consents, stays: true },
        ];
      },
      take: readAllOf,
      clear: clearCustomer,
    });
  }

  private tellUnanswered(companyId: string, now: Date): Promise<void> {
    return this.db.write(companyId, async (tx) => {
      for (const row of await takeUnanswered(tx, companyId, now)) {
        const actor = systemActor(companyId);
        await noteLead(tx, actor, row, 'lead.unanswered', { facts: { ownerId: row.ownerId } });
      }
    });
  }

  /**
   * Who did not buy goes after the time that the company chose. Once a month the company hears how many go
   * the next time; nobody goes who was not in such a word, also not after a shorter time was chosen.
   */
  private clearOld(companyId: string, now: Date): Promise<void> {
    return this.db.write(companyId, async (tx) => {
      const self = await companySelf(tx, companyId);
      const { keepMonths: months } = (await this.companies.of(tx, self)).rules;
      if (months === null) return;
      const told = await lastClearingWord(tx, companyId);
      const today = dayAt(self, +now);
      const isOfThese = told?.months === months;
      if (isOfThese && today < clearingDay(dayAt(self, +told.at))) return;
      const actor = systemActor(companyId);
      if (isOfThese) {
        const old = await silentCustomers(tx, self, months, today);
        if (old.length > 0) await this.requests.clearAll(tx, actor, old, 'lead.cleared');
      }
      const day = clearingDay(today);
      const count = await countSilent(tx, self, months, day);
      if (count === 0) return;
      await recordEvent(tx, actor, {
        type: 'lead.clearingSoon',
        subject: { id: companyId, label: null },
        facts: { count, day, months },
      });
    });
  }

  private tellDue(companyId: string, now: Date): Promise<void> {
    return this.db.write(companyId, async (tx) => {
      const today = dayAt(await companySelf(tx, companyId), +now);
      const rows = await dueRequests(tx, companyId, {
        until: dayAfter(today, REQUEST_AHEAD_DAYS),
        toldBefore: dayAfter(today, -REQUEST_AGAIN_DAYS),
      });
      for (const row of rows) {
        await changeRequest(tx, row, { remindedOn: today });
        const name = (await nameOfCustomer(tx, companyId, row.customerId)) ?? '';
        await noteCustomer(
          tx,
          systemActor(companyId),
          { id: row.customerId, name },
          'customer.dataDue',
          { facts: { kind: row.kind, day: row.answerBy } },
        );
      }
    });
  }

  /** The bytes of their files and their name in the log. Both can go twice. */
  private async forget({ tenantId: companyId, facts }: StoredEvent): Promise<void> {
    for (const id of idsIn(facts.fileIds)) await this.files.remove(companyId, id);
    await this.all.forget(companyId, idsIn(facts.customerIds));
  }
}
