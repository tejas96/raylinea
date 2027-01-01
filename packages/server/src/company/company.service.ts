import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CoachMarks,
  MyMembership,
  Tenant,
  TenantOwners,
  UpdateUserProfile,
} from '@raylinea/contracts';
import { ROLE_CARD_OWNERS_SHOWN } from '@raylinea/domain';
import { ContractException } from '../errors/contract-exception';
import { MyMembershipRepository } from './company.my-membership.repository';
import { CompanyOwnersRepository } from './company.owners.repository';
import { ProfileAdminRepository, type ProfileRow } from './company.profile.admin.repository';
import { CompanyRepository } from './company.repository';

/** The company that a person acts in, their own place in it and their own account: every server answers these. */
@Injectable()
export class CompanyService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CompanyRepository) private readonly companies: CompanyRepository,
    @Inject(MyMembershipRepository) private readonly mine: MyMembershipRepository,
    @Inject(CompanyOwnersRepository) private readonly ownersRead: CompanyOwnersRepository,
    @Inject(ProfileAdminRepository) private readonly accounts: ProfileAdminRepository,
  ) {}

  async me(tenantId: string): Promise<Tenant> {
    const row = await this.companies.me(tenantId);
    if (row === null) throw new NotFoundException('This company no longer exists.');
    return {
      ...row,
      typicalSystemKwp: row.typicalSystemKwp === null ? null : Number(row.typicalSystemKwp),
    };
  }

  /** My own membership's first-run count and who last set my roles. */
  async myMembership(tenantId: string, userId: string): Promise<MyMembership> {
    const row = await this.mine.read(tenantId, userId);
    if (row === null) throw new NotFoundException('You are not on this team.');
    return {
      coachMarksDismissed: row.coachMarksDismissed,
      rolesSetBy: row.rolesSetByName === null ? null : { name: row.rolesSetByName },
    };
  }

  /** The company's owners by name, the first two and a count. */
  async owners(tenantId: string): Promise<TenantOwners> {
    const { names, total } = await this.ownersRead.owners(tenantId, ROLE_CARD_OWNERS_SHOWN);
    return { owners: names.map((name) => ({ name })), more: total - names.length };
  }

  /** Raises my first-run count; a count below the stored one is refused, never applied. */
  async updateMyMembership(
    tenantId: string,
    userId: string,
    body: CoachMarks,
  ): Promise<CoachMarks> {
    const written = await this.mine.passCoachMarks(tenantId, userId, body.coachMarksDismissed);
    switch (written.outcome) {
      case 'done':
        return { coachMarksDismissed: written.count };
      case 'not-found':
        throw new NotFoundException('You are not on this team.');
      case 'lower':
        throw new ContractException(
          'DOMAIN_RULE_VIOLATION',
          `You have already passed ${written.count} of the first-run tips; a passed tip stays passed.`,
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
    }
  }

  /** My own account, changed; an empty patch reads it, as an UPDATE with nothing to set is a query error. */
  async updateProfile(
    userId: string,
    patch: UpdateUserProfile,
  ): Promise<Omit<ProfileRow, 'name'> & { readonly name: string }> {
    const row =
      Object.keys(patch).length === 0
        ? await this.accounts.byId(userId)
        : await this.accounts.update(userId, patch);
    if (row === null) throw new NotFoundException('This account no longer exists.');
    return { ...row, name: row.name ?? '' };
  }
}
