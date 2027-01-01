import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Device } from '@raylinea/contracts';
import {
  type Login,
  loginOf,
  mayActAs,
  permissionsOf,
  UI_SOURCE_LOCALE,
  type UiLanguage,
} from '@raylinea/domain';
import type { Actor, RequestTrace, SignedIn } from '../../common/auth/actor';
import { hashPassword, isPassword } from '../../common/auth/passwords';
import { type Try, TryLimit } from '../../common/auth/tries';
import { CompanyDb } from '../../common/db/company-db';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse, refuseConflict } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { MarketPackService } from '../market/market.public';
import { AccountsAdminRepository, type Person } from './accounts.admin.repository';
import { readSeat } from './seats.repository';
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
    await this.sessions.enter(signedIn.sessionId, companyId);
  }

  /** A company that closed its door leaves the person in the next one they have, if any. */
  async enterAny(signedIn: SignedIn): Promise<boolean> {
    const [company] = await this.accounts.companiesOf(signedIn.personId);
    if (company === undefined) return false;
    await this.sessions.enter(signedIn.sessionId, company.id);
    return true;
  }

  async actAs(signedIn: SignedIn, actor: Actor, memberId: string): Promise<void> {
    const { companyId } = actor;
    await this.db.write(companyId, async (tx) => {
      const own = await readSeat(tx, companyId, signedIn.ownMemberId ?? actor.memberId);
      const teammate = await readSeat(tx, companyId, memberId);
      if (own === null || teammate === null) {
        throw new NotFoundException('There is no such person.');
      }
      const mine = permissionsOf(own.role, own.member.isOwner);
      const { isOwner, name } = teammate.member;
      const theirs = { isOwner, rights: permissionsOf(teammate.role, isOwner).rights };
      if (memberId === own.member.id || !mayActAs(mine.rights, theirs)) {
        refuse('CANNOT_ACT_AS', 'You cannot work as this person.');
      }
      const asMyself = {
        ...actor,
        memberId: own.member.id,
        name: own.member.name,
        roleName: own.role.name ?? own.role.preset,
        acting: null,
      };
      await recordEvent(tx, asMyself, {
        type: 'auth.actingStarted',
        subject: { id: memberId, label: name },
      });
    });
    await this.sessions.actAs(signedIn.sessionId, memberId);
  }

  async stopActing(signedIn: SignedIn): Promise<void> {
    if (signedIn.actor?.acting != null) await this.opener.note(signedIn, 'auth.actingStopped');
    await this.sessions.actAs(signedIn.sessionId, null);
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

function unreadable(): never {
  throw new ContractException(
    'VALIDATION_FAILED',
    'This is neither an email address nor a mobile number.',
    HttpStatus.BAD_REQUEST,
    [{ path: 'login', issue: 'is neither an address nor a number' }],
  );
}
