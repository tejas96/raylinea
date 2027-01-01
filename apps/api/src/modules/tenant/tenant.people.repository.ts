import { Injectable, type OnModuleInit } from '@nestjs/common';
import { type DbTransaction, membershipRole, tenantMembership } from '@raylinea/db';
import {
  type Capability,
  can,
  FOUNDER_ROLE,
  type Rights,
  ROLE_PRESETS,
  type RolePreset,
  rightsOfRoles,
} from '@raylinea/domain';
import { attachCompanyPeople, type CompanyPeople } from '@raylinea/server/company';
import { and, eq, inArray, type SQL, sql } from 'drizzle-orm';

/** What Raylinea's people may do: the roles that their membership holds. */
@Injectable()
export class RolePeople implements CompanyPeople, OnModuleInit {
  onModuleInit(): void {
    attachCompanyPeople(this);
  }

  async rightsOf(tx: DbTransaction, tenantId: string, userId: string): Promise<Rights | null> {
    const rows = await tx
      .select({ role: membershipRole.rolePreset })
      .from(membershipRole)
      .innerJoin(tenantMembership, eq(tenantMembership.id, membershipRole.membershipId))
      .where(
        and(
          eq(membershipRole.tenantId, tenantId),
          eq(tenantMembership.userAccountId, userId),
          eq(tenantMembership.status, 'active'),
        ),
      );
    return rows.length === 0 ? null : rightsOfRoles(rows.map(({ role }) => role));
  }

  holds(capability: Capability): SQL {
    return holdsOneOf(ROLE_PRESETS.filter((preset) => can([preset], capability)));
  }

  isOwner(): SQL {
    return holdsOneOf([FOUNDER_ROLE]);
  }
}

const holdsOneOf = (presets: readonly RolePreset[]): SQL =>
  sql`exists (select 1 from ${membershipRole} where ${and(
    eq(membershipRole.membershipId, tenantMembership.id),
    eq(membershipRole.tenantId, tenantMembership.tenantId),
    inArray(membershipRole.rolePreset, [...presets]),
  )})`;
