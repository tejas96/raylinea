import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Device } from '@raylinea/contracts';
import {
  type Login,
  loginOf,
  mayActAs,
  mayLookAs,
  permissionsOf,
  UI_SOURCE_LOCALE,
  type UiLanguage,
} from '@raylinea/domain';
import type { Actor, RequestTrace, SignedIn } from '../../common/auth/actor';
import { hashPassword, isPassword } from '../../common/auth/passwords';
import { type Try, TryLimit } from '../../common/auth/tries';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse, refuseConflict } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { MarketPackService } from '../market/market.public';
import { AccountsAdminRepository, type Person } from './accounts.admin.repository';
import { readRole, readSeat } from './seats.repository';
import { SessionsAdminRepository } from './sessions.admin.repository';
import { deviceOf, type OpenedSession, SessionsService } from './sessions.service';

export interface TypedLogin {
  readonly login: string;
  readonly marketCode?: string;
}

export interface SignUp extends TypedLogin {
  readonly name: string;
  readonly password: string;
  readonly language?: UiLanguage;
}

export interface SignIn extends TypedLogin {
  readonly password: string;
  readonly signOutDeviceId?: string;
}

/** The door: who comes in, in which company, and as whom. */
@Injectable()
export class AuthService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(SessionsAdminRepository) private readonly sessions: SessionsAdminRepository,
    @Inject(SessionsService) private readonly opener: SessionsService,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
    @Inject(TryLimit) private readonly tries: TryLimit,
    @Inject(CompanyDb) private readonly db: CompanyDb,
  ) {}

  /** What was typed in the one field, or `null` when it is neither an address nor a number. */
  async loginOf({ login, marketCode }: TypedLogin): Promise<Login | null> {
    const market = marketCode === undefined ? null : await this.markets.packOf(marketCode);
    return loginOf(login, market?.pack.formats ?? null);
  }

  async signUp(typed: SignUp, trace: RequestTrace): Promise<OpenedSession> {
    const login = await this.loginOf(typed);
    if (login === null) return unreadable();
    const attempt: Try = { act: 'signUp', account: login.value, address: trace.address };
    await this.tries.take(attempt);
    const person = await this.accounts.create({
      name: typed.name,
      email: login.kind === 'email' ? login.value : null,
      phoneE164: login.kind === 'phone' ? login.value : null,
      passwordHash: await hashPassword(typed.password),
      language: typed.language ?? UI_SOURCE_LOCALE,
    });
    if (person === null) return refuseConflict('LOGIN_TAKEN', 'There is an account already.');
    return this.opener.open(person.id, trace);
  }

  /** The same answer after the same work, whether the account is unknown or the password wrong. */
  async signIn(
    typed: SignIn,
    trace: RequestTrace,
  ): Promise<OpenedSession | { readonly devices: Device[] }> {
    const login = await this.loginOf(typed);
    const attempt: Try = {
      act: 'signIn',
      account: login?.value ?? typed.login.toLowerCase(),
      address: trace.address,
    };
    await this.tries.take(attempt);
    const person = login === null ? null : await this.accounts.byLogin(login);
    const isRight = await isPassword(typed.password, person?.passwordHash ?? null);
    if (person === null || !isRight) {
      throw new ContractException('WRONG_LOGIN', 'The two do not match.', HttpStatus.UNAUTHORIZED);
    }
    await this.tries.forget(attempt);
    const devices = await this.devicesOverLimit(person, typed.signOutDeviceId);
    if (devices !== null) return { devices };
    const opened = await this.opener.open(person.id, trace);
    await this.opener.note(opened.signedIn, 'auth.signedIn');
    return opened;
  }

  async enterCompany(signedIn: SignedIn, companyId: string): Promise<void> {
    const companies = await this.accounts.companiesOf(signedIn.personId);
    if (!companies.some(({ id }) => id === companyId)) {
      throw new NotFoundException('There is no such company.');
    }
    await this.noteStop(signedIn);
    await this.sessions.enter(signedIn.sessionId, companyId);
  }

  /** A company that closed its door leaves the person in the next one they have, if any. */
  async enterAny(signedIn: SignedIn): Promise<boolean> {
    const [company] = await this.accounts.companiesOf(signedIn.personId);
    if (company === undefined) return false;
    await this.noteStop(signedIn);
    await this.sessions.enter(signedIn.sessionId, company.id);
    return true;
  }

  async actAs(signedIn: SignedIn, actor: Actor, memberId: string): Promise<void> {
    await this.takeSeatOf(signedIn, actor, memberId, 'auth.actingStarted');
    await this.sessions.actAs(signedIn.sessionId, { memberId });
  }

  /** The app as a teammate or a role sees it, with nothing to write. */
  async lookAs(
    signedIn: SignedIn,
    actor: Actor,
    { kind, id }: { readonly kind: 'member' | 'role'; readonly id: string },
  ): Promise<void> {
    if (kind === 'member') {
      await this.takeSeatOf(signedIn, actor, id, 'auth.lookedAs');
      await this.sessions.actAs(signedIn.sessionId, { memberId: id, isLooking: true });
      return;
    }
    await this.noteStop(signedIn);
    await this.db.write(actor.companyId, async (tx) => {
      const own = await this.ownSeat(tx, signedIn, actor);
      const role = await readRole(tx, actor.companyId, id);
      if (role === null) throw new NotFoundException('There is no such role.');
      const mine = permissionsOf(own.role, own.member.isOwner);
      if (!mayLookAs(mine.rights, { isOwner: role.preset === 'owner' })) {
        refuse('CANNOT_ACT_AS', 'You cannot look at the app as this role.');
      }
      await recordEvent(tx, asMyself(actor, own), {
        type: 'auth.lookedAsRole',
        subject: { id, label: role.name ?? role.preset },
      });
    });
    await this.sessions.actAs(signedIn.sessionId, { roleId: id, isLooking: true });
  }

  async stopActing(signedIn: SignedIn): Promise<void> {
    await this.noteStop(signedIn);
    await this.sessions.actAs(signedIn.sessionId, {});
  }

  /** However somebody stops to work as a teammate, the log has an end to it. */
  private async noteStop(signedIn: SignedIn): Promise<void> {
    const { actor } = signedIn;
    if (actor?.acting == null || actor.looking !== null) return;
    await this.opener.note(signedIn, 'auth.actingStopped');
  }

  private async ownSeat(tx: CompanyTx, { ownMemberId }: SignedIn, actor: Actor) {
    const own = await readSeat(tx, actor.companyId, ownMemberId ?? actor.memberId);
    if (own === null) throw new NotFoundException('There is no such person.');
    return own;
  }

  /** Refuses whoever may not work as the teammate, and writes down who begins it. */
  private async takeSeatOf(
    signedIn: SignedIn,
    actor: Actor,
    memberId: string,
    type: 'auth.actingStarted' | 'auth.lookedAs',
  ): Promise<void> {
    const { companyId } = actor;
    await this.noteStop(signedIn);
    await this.db.write(companyId, async (tx) => {
      const own = await this.ownSeat(tx, signedIn, actor);
      const teammate = await readSeat(tx, companyId, memberId);
      if (teammate === null) throw new NotFoundException('There is no such person.');
      const mine = permissionsOf(own.role, own.member.isOwner);
      const { isOwner, name } = teammate.member;
      const theirs = { isOwner, rights: permissionsOf(teammate.role, isOwner).rights };
      const may = type === 'auth.lookedAs' ? mayLookAs : mayActAs;
      if (memberId === own.member.id || !may(mine.rights, theirs)) {
        refuse('CANNOT_ACT_AS', 'You cannot work as this person.');
      }
      await recordEvent(tx, asMyself(actor, own), { type, subject: { id: memberId, label: name } });
    });
  }

  /** The devices to choose from when a company lets a person stay signed in on no more. */
  private async devicesOverLimit(person: Person, endId?: string): Promise<Device[] | null> {
    const limits = (await this.accounts.companiesOf(person.id)).flatMap(({ deviceLimit }) =>
      deviceLimit === null ? [] : [deviceLimit],
    );
    if (limits.length === 0) return null;
    if (endId !== undefined) await this.sessions.end(person.id, endId);
    const open = await this.sessions.of(person.id);
    return open.length < Math.min(...limits) ? null : open.map((each) => deviceOf(each, null));
  }
}

type OwnSeat = NonNullable<Awaited<ReturnType<typeof readSeat>>>;

/** The person behind the mask: who begins to act or to look is never the teammate of the last time. */
const asMyself = (actor: Actor, { member, role }: OwnSeat): Actor => ({
  ...actor,
  memberId: member.id,
  name: member.name,
  roleName: role.name ?? role.preset,
  acting: null,
});

function unreadable(): never {
  throw new ContractException(
    'VALIDATION_FAILED',
    'This is neither an email address nor a mobile number.',
    HttpStatus.BAD_REQUEST,
    [{ path: 'login', issue: 'is neither an address nor a number' }],
  );
}
