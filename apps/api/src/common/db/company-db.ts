import { Inject, Injectable } from '@nestjs/common';
import type { DbTransaction, TenantPool, TenantScopedDb } from '@raylinea/db';
import { OutboxDispatcher } from '../temporal/outbox.dispatcher';
import { outboxIdsOf } from '../temporal/outbox.repository';
import { TENANT_DB } from './tenant.token';

/** An open transaction that sees one company's rows alone. A service passes it to its repositories. */
export type CompanyTx = TenantScopedDb;

/** A transaction of either pool: what the writers of events and handoffs take. */
export type AnyTx = DbTransaction;

/** At most this many jobs start with the answer; a big import leaves the rest to the sweep. */
const START_AT_ONCE = 50;

/**
 * The one door to a company's rows. Nest no call in another: the second would be its own transaction
 * and could wait for the first for ever.
 */
@Injectable()
export class CompanyDb {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(TENANT_DB) private readonly pool: TenantPool,
    @Inject(OutboxDispatcher) private readonly dispatcher: OutboxDispatcher,
  ) {}

  read<T>(companyId: string, run: (tx: CompanyTx) => Promise<T>): Promise<T> {
    return this.pool.withTenantTransaction(companyId, run);
  }

  /** The same, and after the commit the jobs that its events ask for start without a wait. */
  async write<T>(companyId: string, run: (tx: CompanyTx) => Promise<T>): Promise<T> {
    let waiting: readonly string[] = [];
    const result = await this.pool.withTenantTransaction(companyId, async (tx) => {
      const made = await run(tx);
      waiting = outboxIdsOf(tx);
      return made;
    });
    this.start(waiting);
    return result;
  }

  /** For a write on the admin path, after its commit. Nobody waits for it, and it never fails. */
  start(outboxIds: readonly string[]): void {
    void this.startEach(outboxIds.slice(0, START_AT_ONCE));
  }

  private async startEach(outboxIds: readonly string[]): Promise<void> {
    for (const id of outboxIds) await this.dispatcher.dispatchNow(id);
  }
}
