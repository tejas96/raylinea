import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { type BusinessEventActivities, businessEventWorkflow } from '@raylinea/contracts/workflows';
import { CompanyDb } from '../db/company-db';
import type { StoredEvent } from '../db/stored-event';
import { TemporalActivityHost } from '../temporal/temporal.activity-host';
import { readEvent } from './event.repository';
import { EventListeners } from './event-listeners';

const ONE_MINUTE = 1;

/** The steps of `businessEvent`: who listens to this event, and one listener's run. */
@Injectable()
export class EventActivityRegistration implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(CompanyDb) private readonly db: CompanyDb,
  ) {}

  onModuleInit(): void {
    const activities: BusinessEventActivities = {
      listenersOf: async ({ tenantId, eventId }) => {
        const event = await this.read(tenantId, eventId);
        if (event === null) return [];
        return this.listeners
          .of(event.type)
          .map(({ name, minutes = ONE_MINUTE }) => ({ name, minutes }));
      },
      runListener: async ({ tenantId, eventId, listener }) => {
        const event = await this.read(tenantId, eventId);
        if (event !== null) await this.listeners.named(listener)?.handle(event);
      },
    };
    this.host.register({ taskQueue: businessEventWorkflow.taskQueue, activities });
  }

  private read(companyId: string, eventId: string): Promise<StoredEvent | null> {
    return this.db.read(companyId, (tx) => readEvent(tx, companyId, eventId));
  }
}
