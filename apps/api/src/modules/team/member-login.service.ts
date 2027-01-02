import { Inject, Injectable, NotFoundException, type OnModuleInit } from '@nestjs/common';
import type { Device, SecretLink } from '@raylinea/contracts';
import type { EventType } from '@raylinea/domain';
import { type Actor, ownIdOf } from '../../common/auth/actor';
import { hashPassword } from '../../common/auth/passwords';
import { CompanyDb } from '../../common/db/company-db';
import { rightHolders } from '../../common/db/right-holders';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { NoticeRules } from '../../common/notices/notice-rules';
import {
  AccountsAdminRepository,
  deviceOf,
  PasswordsService,
  type Person,
  SessionsAdminRepository,
} from '../auth/auth.public';
import { lockMember, type Seat } from './team.repository';
import { refuseOwnSeat, refuseUntouchable } from './team.rules';

/** What an owner or an admin does for the login of a teammate. */
@Injectable()
export class MemberLoginService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(SessionsAdminRepository) private readonly sessions: SessionsAdminRepository,
    @Inject(PasswordsService) private readonly passwords: PasswordsService,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
  ) {}

  onModuleInit(): void {
    this.notices.register({
      name: 'auth.passwordForgotten',
      kind: 'auth.passwordForgotten',
      types: ['auth.passwordForgotten'],
      to: ({ tenantId }, tx) => rightHolders(tx, tenantId, 'team.manage'),
    });
  }

  async makeResetLink(actor: Actor, id: string): Promise<SecretLink> {
    const { person, made } = await this.open(actor, id, 'team.resetLinkMade', (personId) =>
      this.passwords.makeLink(personId),
    );
    return this.passwords.mailLink(person, made);
  }

  /** A password to tell the person, who must choose their own with it before anything else opens. */
  async setPassword(actor: Actor, id: string, password: string): Promise<void> {
    const passwordHash = await hashPassword(password);
    const { person } = await this.open(actor, id, 'team.passwordSet', (personId) =>
      this.accounts.setPassword(personId, passwordHash, ownIdOf(actor)),
    );
    await this.sessions.endAll(person.id);
  }

  async devices(actor: Actor, id: string): Promise<Device[]> {
    const { person } = await this.db.read(actor.companyId, async (tx) =>
      this.reach(actor, await lockMember(tx, actor, id)),
    );
    return (await this.sessions.of(person.id))
      .filter((session) => session.activeTenantId === actor.companyId)
      .map((session) => deviceOf(session, null));
  }

  /** On one device, or on all. */
  async signOut(actor: Actor, id: string, deviceId?: string): Promise<void> {
    const { person, member } = await this.db.read(actor.companyId, async (tx) =>
      this.reach(actor, await lockMember(tx, actor, id)),
    );
    const ended = await this.sessions.endIn(person.id, actor.companyId, deviceId);
    if (deviceId !== undefined && ended === 0) {
      throw new NotFoundException('This device is not signed in.');
    }
    await this.db.write(actor.companyId, (tx) =>
      recordEvent(tx, actor, { type: 'team.signedOut', subject: { id, label: member.name } }),
    );
  }

  /**
   * Makes a way into the login of a person of this company alone. In another company the same login opens
   * other data, which an admin of this one must not reach: that person asks for a link by themselves.
   * The seat is held meanwhile, so that no other role comes between the check and the way in.
   */
  private open<Made>(
    actor: Actor,
    id: string,
    type: Extract<EventType, 'team.resetLinkMade' | 'team.passwordSet'>,
    make: (personId: string) => Promise<Made>,
  ): Promise<{ readonly person: Person; readonly made: Made }> {
    // For the own login the current password is asked, which a way in goes round.
    refuseOwnSeat(actor, id);
    return this.db.write(actor.companyId, async (tx) => {
      const { person, member } = await this.reach(actor, await lockMember(tx, actor, id));
      if ((await this.accounts.countCompanies(person.id)) > 1) {
        return refuse('IN_OTHER_COMPANIES', 'This person works in another company too.');
      }
      const made = await make(person.id);
      await recordEvent(tx, actor, { type, subject: { id, label: member.name } });
      return { person, made };
    });
  }

  /** The login behind an active member whom the actor may manage. */
  private async reach(actor: Actor, seat: Seat) {
    refuseUntouchable(actor, seat);
    const { member } = seat;
    const person = await this.accounts.byId(member.personId);
    if (person === null || member.offAt !== null) {
      return refuse('NOT_ACTIVE', 'This person is switched off.');
    }
    return { person, member };
  }
}
