import { Inject, Injectable } from '@nestjs/common';
import {
  companyCard,
  personCard,
  type TenantPool,
  tenantMembership,
  userAccount,
} from '@raylinea/db/studio';
import { shownPhone } from '@raylinea/server/db/members.repository';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq } from 'drizzle-orm';

/** A person of a product as they stand now, read on each call: a right taken away ends at once. */
@Injectable()
export class StudioPersonRepository {
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** `null`: nobody, or somebody the product took off its list. */
  async active(tenantId: string, userId: string) {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select({
          userId: userAccount.id,
          phoneE164: shownPhone,
          name: userAccount.name,
          interfaceLanguage: userAccount.interfaceLanguage,
          unitPreference: userAccount.unitPreference,
          studioHelpersOff: userAccount.studioHelpersOff,
          numberEntry: userAccount.numberEntry,
          access: personCard.access,
          seesAll: personCard.seesAll,
          paused: companyCard.paused,
        })
        .from(personCard)
        .innerJoin(userAccount, eq(userAccount.id, personCard.userAccountId))
        .innerJoin(companyCard, eq(companyCard.tenantId, personCard.tenantId))
        .innerJoin(
          tenantMembership,
          and(
            eq(tenantMembership.tenantId, personCard.tenantId),
            eq(tenantMembership.userAccountId, personCard.userAccountId),
            eq(tenantMembership.status, 'active'),
          ),
        )
        .where(and(eq(personCard.tenantId, tenantId), eq(personCard.userAccountId, userId)));
      return row ?? null;
    });
  }
}
