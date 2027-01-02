import { randomBytes } from 'node:crypto';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { RECOVERY_CODE_BYTES, readRecoveryCode, recoveryCodeOf } from '@raylinea/domain';
import type { RequestTrace, SignedIn } from '../../common/auth/actor';
import { hashPassword } from '../../common/auth/passwords';
import { hashSecret } from '../../common/auth/secrets';
import { TryLimit } from '../../common/auth/tries';
import { refuse } from '../../common/errors/refuse';
import { HomeSteps } from '../../common/home/home-sources';
import { NoticeRules } from '../../common/notices/notice-rules';
import { AccountsAdminRepository, type Person } from './accounts.admin.repository';
import { AuthService, type TypedLogin } from './auth.service';
import { PasswordsService } from './passwords.service';
import { PlacesService } from './places.service';
import { RecoveryAdminRepository } from './recovery.admin.repository';
import { SessionsAdminRepository } from './sessions.admin.repository';
import { type OpenedSession, SessionsService } from './sessions.service';

/**
 * The code that an owner keeps on paper. Nobody in a company can give its owner a new password, and a
 * link needs a mail service: with the code an owner is never shut out.
 */
@Injectable()
export class RecoveryService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(RecoveryAdminRepository) private readonly codes: RecoveryAdminRepository,
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(SessionsAdminRepository) private readonly sessions: SessionsAdminRepository,
    @Inject(SessionsService) private readonly opener: SessionsService,
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(PasswordsService) private readonly passwords: PasswordsService,
    @Inject(PlacesService) private readonly places: PlacesService,
    @Inject(TryLimit) private readonly tries: TryLimit,
    @Inject(HomeSteps) private readonly steps: HomeSteps,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
  ) {}

  onModuleInit(): void {
    this.steps.register({
      name: 'account.recovery',
      isFor: ({ isOwner }) => isOwner,
      isDone: (_, { companyId, memberId }) => this.codes.hasOne(companyId, memberId),
    });
    for (const type of ['auth.recoveryMade', 'auth.recoveryUsed'] as const) {
      this.notices.register({
        name: type,
        kind: type,
        types: [type],
        // Somebody with their password could have done it, so they hear of it themselves.
        reachesDoer: true,
        to: async ({ subjectId }) => [subjectId],
      });
    }
  }

  /** Only the owner of an open company: a helper elsewhere who knows the password cannot make one. */
  async make(signedIn: SignedIn, password: string): Promise<string> {
    const { id } = await this.passwords.confirm(signedIn, password);
    if (!(await this.accounts.companiesOf(id)).some(({ isOwner }) => isOwner)) {
      return refuse('OWNER_ONLY', 'Only the owner of a company needs a recovery code.');
    }
    const code = recoveryCodeOf(randomBytes(RECOVERY_CODE_BYTES));
    await this.codes.put(id, hashSecret(code));
    await this.opener.noteInEach(id, 'auth.recoveryMade', signedIn.trace);
    return code;
  }

  /** The same answer for a login that nobody has, for one without a code, and for a wrong code. */
  async use(
    { code, password, ...typed }: TypedLogin & { readonly code: string; readonly password: string },
    trace: RequestTrace,
  ): Promise<OpenedSession> {
    const login = await this.auth.loginOf(typed);
    const account = login?.value ?? typed.login.toLowerCase();
    const attempt = { act: 'recover', account, address: trace.address } as const;
    await this.tries.take(attempt);
    const person = login === null ? null : await this.accounts.byLogin(login);
    const read = readRecoveryCode(code);
    if (person === null || read === null) return refuseCode();
    const codeHash = hashSecret(read);
    // Before the slow hash, so a wrong code costs nothing and does not use up the right one.
    if (!(await this.codes.isRight(person.id, codeHash))) return refuseCode();
    const passwordHash = await hashPassword(password);
    const madeAt = await this.codes.use(person.id, codeHash);
    if (madeAt === null) return refuseCode();
    await this.accounts.setPassword(person.id, passwordHash);
    await this.sessions.endAll(person.id);
    await this.letIn(person, madeAt, trace);
    await this.tries.forget(attempt);
    return this.opener.open(person.id, trace);
  }

  private async letIn(person: Person, madeAt: Date, trace: RequestTrace): Promise<void> {
    await this.places.openByOwn(person, { by: 'ownCode', since: madeAt }, trace);
    await this.opener.noteInEach(person.id, 'auth.recoveryUsed', trace);
  }
}

function refuseCode(): never {
  return refuse('WRONG_CODE', 'This login and this code do not belong together.');
}
