import { Inject, Injectable, NotFoundException, type OnModuleInit } from '@nestjs/common';
import type { Device, ListQuery, Member, Paginated, SecretLink } from '@raylinea/contracts';
import type { Actor, SignedIn } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { nextVersion, refuseStale } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { FactSources } from '../../common/facts/fact-sources';
import { NoticeRules } from '../../common/notices/notice-rules';
import { SearchSources } from '../../common/search/search-sources';
import { Subjects } from '../../common/subjects/subjects';
import { OpenWork } from '../../common/work/open-work';
import {
  AccountsAdminRepository,
  deviceOf,
  PasswordsService,
  SessionsAdminRepository,
} from '../auth/auth.public';
import { lockRole, readyRole, refuseBeyond, roleLabel } from '../role/role.public';
import { memberFacts, personFacts } from './team.facts';
import {
  changeMember,
  findMembers,
  listMembers,
  lockMember,
  readMembers,
  type Seat,
} from './team.repository';
import { memberWire, refuseUntouchable } from './team.rules';

/** The people of a company and what an admin does for them. */
@Injectable()
export class TeamService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(SessionsAdminRepository) private readonly sessions: SessionsAdminRepository,
    @Inject(PasswordsService) private readonly passwords: PasswordsService,
    @Inject(OpenWork) private readonly openWork: OpenWork,
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(FactSources) private readonly facts: FactSources,
    @Inject(SearchSources) private readonly search: SearchSources,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
  ) {}

  onModuleInit(): void {
    this.subjects.register({
      name: 'member',
      read: async (tx, actor, ids) =>
        (await readMembers(tx, actor, ids)).map(({ member }) => ({
          id: member.id,
          label: member.name,
          memberId: member.id,
        })),
    });
    this.facts.register({ name: 'person', read: personFacts });
    this.facts.register({ name: 'member', read: memberFacts });
    this.search.register({
      name: 'member',
      find: async (tx, actor, text, limit) =>
        (await findMembers(tx, actor, text, limit)).map(({ member }) => ({
          kind: 'member',
          id: member.id,
          label: member.name,
          detail: member.email ?? member.phoneE164,
        })),
    });
    this.notices.register({
      name: 'team.roleGiven',
      kind: 'team.roleGiven',
      types: ['team.roleGiven', 'team.ownerChanged'],
      to: async ({ subjectId }) => [subjectId],
    });
  }

  list(
    actor: Actor,
    query: ListQuery & { readonly state: 'on' | 'off' | 'all' },
  ): Promise<Paginated<Member>> {
    return this.db.read(actor.companyId, async (tx) => {
      const { rows, totalCount } = await listMembers(tx, actor, query);
      return { items: rows.map((seat) => memberWire(actor, seat)), totalCount };
    });
  }

  read(actor: Actor, id: string): Promise<Member> {
    return this.db.read(actor.companyId, (tx) => this.one(tx, actor, id));
  }

  giveRole(actor: Actor, id: string, roleId: string, version: number): Promise<Member> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const next = await lockRole(tx, companyId, roleId);
      const seat = await lockMember(tx, actor, id);
      await refuseStale(tx, companyId, seat.member, version);
      refuseUntouchable(actor, seat);
      if (seat.member.isOwner || next.preset === 'owner') {
        return refuse('OWNER_STAYS', 'The owner hands the company over in another way.');
      }
      refuseBeyond(actor, next.rights);
      if (next.id === seat.role.id) return memberWire(actor, seat);
      await changeMember(tx, companyId, id, { roleId, ...nextVersion(seat.member, actor) });
      await recordEvent(tx, actor, {
        type: 'team.roleGiven',
        subject: { id, label: seat.member.name },
        changes: { role: { from: roleLabel(seat.role), to: roleLabel(next) } },
        facts: { role: roleLabel(next) },
      });
      return this.one(tx, actor, id);
    });
  }

  /** What stands open on a person's name, for the question who takes it over. */
  work(actor: Actor, id: string): Promise<{ kind: string; count: number }[]> {
    const { companyId } = actor;
    return this.db.read(companyId, async (tx) => {
      await this.one(tx, actor, id);
      const counted: { kind: string; count: number }[] = [];
      for (const kind of this.openWork.all()) {
        const count = await kind.count(tx, companyId, id);
        if (count > 0) counted.push({ kind: kind.name, count });
      }
      return counted;
    });
  }

  async switchOff(actor: Actor, id: string, handOverToId: string | undefined): Promise<Member> {
    const { companyId } = actor;
    const { personId, member } = await this.db.write(companyId, async (tx) => {
      const seat = await lockMember(tx, actor, id);
      refuseUntouchable(actor, seat);
      if (seat.member.isOwner || id === actor.memberId) {
        return refuse('OWNER_STAYS', 'Nobody switches the owner or themselves off.');
      }
      const heir = handOverToId === undefined ? null : await this.heir(tx, actor, id, handOverToId);
      if (heir !== null) {
        for (const kind of this.openWork.all()) await kind.handOver(tx, actor, id, heir.id);
      }
      if (seat.member.offAt === null) {
        await changeMember(tx, companyId, id, {
          offAt: new Date(),
          ...nextVersion(seat.member, actor),
        });
        await recordEvent(tx, actor, {
          type: 'team.switchedOff',
          subject: { id, label: seat.member.name },
          facts: { handedTo: heir?.name ?? null },
        });
      }
      return { personId: seat.member.personId, member: await this.one(tx, actor, id) };
    });
    // The guard refuses them already; this ends the sessions themselves.
    await this.sessions.endIn(personId, companyId);
    return member;
  }

  switchOn(actor: Actor, id: string): Promise<Member> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const seat = await lockMember(tx, actor, id);
      refuseUntouchable(actor, seat);
      if (seat.member.offAt === null) return memberWire(actor, seat);
      await changeMember(tx, companyId, id, { offAt: null, ...nextVersion(seat.member, actor) });
      await recordEvent(tx, actor, {
        type: 'team.switchedOn',
        subject: { id, label: seat.member.name },
      });
      return this.one(tx, actor, id);
    });
  }

  /**
   * Only for a person of this company alone. In another company the same login opens other data, which an
   * admin of this one must not reach: that person asks for a link by themselves.
   */
  async makeResetLink(actor: Actor, id: string): Promise<SecretLink> {
    const person = await this.reachable(actor, id);
    if ((await this.accounts.companiesOf(person.id)).length > 1) {
      return refuse('IN_OTHER_COMPANIES', 'This person works in another company too.');
    }
    const link = await this.passwords.makeLink(person);
    await this.note(actor, id, 'team.resetLinkMade');
    return link;
  }

  async devices(actor: Actor, id: string): Promise<Device[]> {
    const { id: personId } = await this.reachable(actor, id);
    return (await this.sessions.of(personId))
      .filter((session) => session.activeTenantId === actor.companyId)
      .map((session) => deviceOf(session, null));
  }

  /** On one device, or on all. */
  async signOut(actor: Actor, id: string, deviceId?: string): Promise<void> {
    const { id: personId } = await this.reachable(actor, id);
    const ended = await this.sessions.endIn(personId, actor.companyId, deviceId);
    if (deviceId !== undefined && ended === 0) {
      throw new NotFoundException('This device is not signed in.');
    }
    await this.note(actor, id, 'team.signedOut');
  }

  async handOver(signedIn: SignedIn, actor: Actor, toId: string, password: string): Promise<void> {
    await this.passwords.confirm(signedIn, password);
    const { companyId, memberId } = actor;
    await this.db.write(companyId, async (tx) => {
      const [ownerRole, adminRole] = [
        await readyRole(tx, companyId, 'owner'),
        await readyRole(tx, companyId, 'admin'),
      ];
      const old = await lockMember(tx, actor, memberId);
      const next = await lockMember(tx, actor, toId);
      if (next.member.offAt !== null || toId === memberId) {
        return refuse('NOT_ACTIVE', 'This person cannot take the company over.');
      }
      // The old one first: there is never more than one owner, not even inside the change.
      await changeMember(tx, companyId, memberId, {
        isOwner: false,
        roleId: adminRole.id,
        ...nextVersion(old.member, actor),
      });
      await changeMember(tx, companyId, toId, {
        isOwner: true,
        roleId: ownerRole.id,
        ...nextVersion(next.member, actor),
      });
      await recordEvent(tx, actor, {
        type: 'team.ownerChanged',
        subject: { id: toId, label: next.member.name },
        facts: { role: 'owner', before: old.member.name },
      });
    });
  }

  private async one(tx: CompanyTx, actor: Actor, id: string): Promise<Member> {
    return memberWire(actor, foundOne(await readMembers(tx, actor, [id])));
  }

  private async heir(
    tx: CompanyTx,
    actor: Actor,
    fromId: string,
    toId: string,
  ): Promise<Seat['member']> {
    const { member } = await lockMember(tx, actor, toId);
    if (member.offAt !== null || toId === fromId) {
      return refuse('NOT_ACTIVE', 'This person cannot take the work over.');
    }
    return member;
  }

  /** The login behind an active member whom the actor may manage. */
  private async reachable(actor: Actor, id: string) {
    const seat = await this.db.read(actor.companyId, (tx) => lockMember(tx, actor, id));
    refuseUntouchable(actor, seat);
    const person = await this.accounts.byId(seat.member.personId);
    if (person === null || seat.member.offAt !== null) {
      return refuse('NOT_ACTIVE', 'This person is switched off.');
    }
    return person;
  }

  private async note(
    actor: Actor,
    id: string,
    type: 'team.resetLinkMade' | 'team.signedOut',
  ): Promise<void> {
    await this.db.write(actor.companyId, async (tx) => {
      const { name } = await this.one(tx, actor, id);
      await recordEvent(tx, actor, { type, subject: { id, label: name } });
    });
  }
}
