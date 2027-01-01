import { Inject, Injectable } from '@nestjs/common';
import { type Db, signInAttempt } from '@raylinea/db';
import { and, count, eq, gt, lte, min, type SQL, sql } from 'drizzle-orm';
import { ADMIN_DB } from '../db/admin.token';
import type { AnyTx } from '../db/company-db';

export interface Tries {
  readonly count: number;
  readonly oldest: number | null;
}

export interface TryKey {
  readonly act: string;
  readonly accountHash: string;
  readonly addressHash: string;
}

export interface TryLimits {
  readonly account: number;
  readonly address: number;
}

@Injectable()
export class TriesAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /**
   * Counts a try in, unless there were too many before it, and gives the counts before it. Tries of one
   * account, and from one address, take their turns, so that many guesses at the same moment do not all slip through.
   */
  async take(
    { act, accountHash, addressHash }: TryKey,
    { since, now, limits }: { since: Date; now: Date; limits: TryLimits },
  ): Promise<readonly [Tries, Tries]> {
    return this.db.transaction(async (tx) => {
      const ofAccount = and(eq(signInAttempt.act, act), eq(signInAttempt.accountHash, accountHash));
      const ofAddress = and(eq(signInAttempt.act, act), eq(signInAttempt.addressHash, addressHash));
      // The account first, always: two that share an address never wait for each other in a ring.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`try:${act}:${accountHash}`}))`);
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${`from:${act}:${addressHash}`}))`,
      );
      const byAccount = await counted(tx, ofAccount, since);
      const byAddress = await counted(tx, ofAddress, since);
      if (byAccount.count < limits.account && byAddress.count < limits.address) {
        await tx.insert(signInAttempt).values({ act, accountHash, addressHash, at: now });
      }
      return [byAccount, byAddress];
    });
  }

  /** A right password ends the count of its account; the address keeps its own. */
  async forget(act: string, accountHash: string): Promise<void> {
    await this.db
      .delete(signInAttempt)
      .where(and(eq(signInAttempt.act, act), eq(signInAttempt.accountHash, accountHash)));
  }

  async forgetBefore(when: Date): Promise<void> {
    await this.db.delete(signInAttempt).where(lte(signInAttempt.at, when));
  }
}

async function counted(tx: AnyTx, whose: SQL | undefined, since: Date): Promise<Tries> {
  const [row] = await tx
    .select({ count: count(), oldest: min(signInAttempt.at) })
    .from(signInAttempt)
    .where(and(whose, gt(signInAttempt.at, since)));
  return { count: row?.count ?? 0, oldest: row?.oldest?.getTime() ?? null };
}
