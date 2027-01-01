import { Injectable, type OnModuleInit } from '@nestjs/common';
import { type DbTransaction, personCard, tenantMembership } from '@raylinea/db/studio';
import {
  type Capability,
  may,
  type Rights,
  rightsOfAccess,
  STUDIO_ACCESS,
  type StudioAccess,
} from '@raylinea/domain';
import { attachCompanyPeople, type CompanyPeople } from '@raylinea/server/company';
import { and, eq, inArray, type SQL, sql } from 'drizzle-orm';

/** What a product's people may do: what its card says of each, an editor or a viewer. */
@Injectable()
export class CardPeople implements CompanyPeople, OnModuleInit {
  onModuleInit(): void {
    attachCompanyPeople(this);
  }

  async rightsOf(tx: DbTransaction, tenantId: string, userId: string): Promise<Rights | null> {
    const [row] = await tx
      .select({ access: personCard.access, seesAll: personCard.seesAll })
      .from(personCard)
      .innerJoin(
        tenantMembership,
        and(
          eq(tenantMembership.tenantId, personCard.tenantId),
          eq(tenantMembership.userAccountId, personCard.userAccountId),
          eq(tenantMembership.status, 'active'),
        ),
      )
      .where(and(eq(personCard.tenantId, tenantId), eq(personCard.userAccountId, userId)));
    return row === undefined ? null : rightsOfAccess({ ...row, paused: false });
  }

  holds(capability: Capability): SQL {
    return isOneOf(
      STUDIO_ACCESS.filter((access) =>
        may(rightsOfAccess({ access, seesAll: true, paused: false }), capability),
      ),
    );
  }

  /** The product keeps its owner to itself: each editor answers for the company here. */
  isOwner(): SQL {
    return isOneOf(['editor']);
  }
}

const isOneOf = (access: readonly StudioAccess[]): SQL =>
  sql`exists (select 1 from ${personCard} where ${and(
    eq(personCard.tenantId, tenantMembership.tenantId),
    eq(personCard.userAccountId, tenantMembership.userAccountId),
    inArray(personCard.access, [...access]),
  )})`;
