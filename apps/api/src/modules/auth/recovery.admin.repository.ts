import { Inject, Injectable } from '@nestjs/common';
import { type Db, membership, recoveryCode } from '@raylinea/db';
import { and, eq } from 'drizzle-orm';
import { ADMIN_DB } from '../../common/db/admin.token';

/** The codes that open a login once. They belong to no company, as the login does not. */
@Injectable()
export class RecoveryAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async madeAt(personId: string): Promise<Date | null> {
    const [row] = await this.db
      .select({ at: recoveryCode.createdAt })
      .from(recoveryCode)
      .where(eq(recoveryCode.personId, personId));
    return row?.at ?? null;
  }

  async hasOne(companyId: string, memberId: string): Promise<boolean> {
    const rows = await this.db
      .select({ at: recoveryCode.createdAt })
      .from(recoveryCode)
      .innerJoin(membership, eq(membership.personId, recoveryCode.personId))
      .where(and(eq(membership.tenantId, companyId), eq(membership.id, memberId)));
    return rows.length > 0;
  }

  /** The last code of the person ends with it. */
  async put(personId: string, codeHash: string): Promise<void> {
    const values = { codeHash, createdAt: new Date() };
    await this.db
      .insert(recoveryCode)
      .values({ personId, ...values })
      .onConflictDoUpdate({ target: recoveryCode.personId, set: values });
  }

  async isRight(personId: string, codeHash: string): Promise<boolean> {
    return (await this.db.$count(recoveryCode, this.same(personId, codeHash))) > 0;
  }

  /** Uses it up, and says when it was made: of two at the same moment only one gets an answer. */
  async use(personId: string, codeHash: string): Promise<Date | null> {
    const [row] = await this.db
      .delete(recoveryCode)
      .where(this.same(personId, codeHash))
      .returning({ at: recoveryCode.createdAt });
    return row?.at ?? null;
  }

  private same(personId: string, codeHash: string) {
    return and(eq(recoveryCode.personId, personId), eq(recoveryCode.codeHash, codeHash));
  }
}
