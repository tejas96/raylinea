import { Inject, Injectable } from '@nestjs/common';
import type { SecretLink, SignInHelp } from '@raylinea/contracts';
import { isUiLanguage, RESET_LINK_LIFE_MS, UI_SOURCE_LOCALE } from '@raylinea/domain';
import { createTranslator } from '@raylinea/i18n';
import { PinoLogger } from 'nestjs-pino';
import type { RequestTrace, SignedIn } from '../../common/auth/actor';
import { hashPassword, isPassword } from '../../common/auth/passwords';
import { hashSecret, randomSecret } from '../../common/auth/secrets';
import { TryLimit } from '../../common/auth/tries';
import { refuse, refuseOver } from '../../common/errors/refuse';
import { MAILER, type Mailer } from '../../common/mail/mail.port';
import { secretLink } from '../../common/web-links';
import { ENV } from '../../config/env';
import { AccountsAdminRepository, type Person } from './accounts.admin.repository';
import { AuthService, type TypedLogin } from './auth.service';
import { PlacesService } from './places.service';
import { SessionsAdminRepository } from './sessions.admin.repository';
import { type OpenedSession, SessionsService } from './sessions.service';

/** A forgotten, a changed and a checked password. */
@Injectable()
export class PasswordsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(SessionsAdminRepository) private readonly sessions: SessionsAdminRepository,
    @Inject(SessionsService) private readonly opener: SessionsService,
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(PlacesService) private readonly places: PlacesService,
    @Inject(TryLimit) private readonly tries: TryLimit,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(PasswordsService.name);
  }

  help(): SignInHelp {
    return { isMailSet: this.mailer.isSet, supportEmail: ENV.SUPPORT_EMAIL ?? null };
  }

  /** Answers before it looks: neither the words nor the time say whether there is an account. */
  async forgot(typed: TypedLogin, trace: RequestTrace): Promise<SignInHelp> {
    const login = await this.auth.loginOf(typed);
    const account = login?.value ?? typed.login.toLowerCase();
    const attempt = { act: 'forgot', account, address: trace.address } as const;
    await this.tries.take(attempt);
    if (login !== null) {
      void this.accounts
        .byLogin(login)
        .then((person) => (person === null ? undefined : this.helpPerson(person, trace)))
        .catch((error: unknown) => this.logger.error({ err: error }, 'a reset link was not made'));
    }
    return this.help();
  }

  /** A link by mail, or else a word to those who can make one. */
  private async helpPerson(person: Person, trace: RequestTrace): Promise<void> {
    if (person.email === null || !this.mailer.isSet) {
      return this.opener.noteForgotten(person, trace);
    }
    await this.mailLink(person, await this.makeLink(person.id, null));
  }

  /** A new one-time link; the last one ends. `madeIn`: the company whose team made it, and can read it. */
  async makeLink(personId: string, madeIn: string | null): Promise<Omit<SecretLink, 'isMailed'>> {
    const secret = randomSecret();
    const expiresAt = new Date(Date.now() + RESET_LINK_LIFE_MS);
    await this.accounts.addReset(personId, hashSecret(secret), expiresAt, madeIn);
    return { link: secretLink('reset', secret), expiresAt: expiresAt.toISOString() };
  }

  /** The mail goes to the person, if they have an address. */
  async mailLink(person: Person, made: Omit<SecretLink, 'isMailed'>): Promise<SecretLink> {
    return { ...made, isMailed: await this.mail(person, made.link) };
  }

  isOpen(secret: string): Promise<boolean> {
    return this.accounts.isResetOpen(hashSecret(secret));
  }

  /** Who chose it is in: they proved both, so nobody asks for it once more. */
  async reset(secret: string, password: string, trace: RequestTrace): Promise<OpenedSession> {
    const tokenHash = hashSecret(secret);
    // Before the slow hash, so a wrong link costs nothing.
    if (!(await this.accounts.isResetOpen(tokenHash))) return refuseOver();
    const passwordHash = await hashPassword(password);
    const used = await this.accounts.useReset(tokenHash);
    if (used === null) return refuseOver();
    const { personId, madeIn } = used;
    if (madeIn !== null) await this.places.closeBeside(personId, madeIn);
    await this.accounts.setPassword(personId, passwordHash);
    await this.sessions.endAll(personId);
    const person = madeIn === null ? await this.accounts.byId(personId) : null;
    if (person !== null) {
      await this.places.openByOwn(person, { by: 'ownMail', since: person.loginChangedAt }, trace);
    }
    await this.opener.noteInEach(personId, 'auth.passwordReset', trace);
    return this.opener.open(personId, trace);
  }

  /** Who came with a temporary password has just typed it, and is not asked for it again. */
  async change(signedIn: SignedIn, current: string | undefined, next: string): Promise<void> {
    const person = signedIn.mustChoosePassword
      ? await this.accounts.byId(signedIn.personId)
      : await this.confirm(signedIn, current ?? '');
    if (await isPassword(next, person?.passwordHash ?? null)) {
      return refuse('SAME_PASSWORD', 'Choose another password than the one you have.');
    }
    await this.accounts.setPassword(signedIn.personId, await hashPassword(next));
    await this.sessions.endAll(signedIn.personId, signedIn.sessionId);
    await this.opener.note(signedIn, 'auth.passwordChanged');
  }

  /** Asks for the password again before something that cannot be taken back. */
  async confirm({ personId, trace }: SignedIn, password: string): Promise<Person> {
    const attempt = { act: 'password', account: personId, address: trace.address } as const;
    await this.tries.take(attempt);
    const person = await this.accounts.byId(personId);
    const isRight = await isPassword(password, person?.passwordHash ?? null);
    if (person === null || !isRight) return refuse('WRONG_PASSWORD', 'This is not the password.');
    await this.tries.forget(attempt);
    return person;
  }

  private async mail(person: Person, link: string): Promise<boolean> {
    if (person.email === null || !this.mailer.isSet) return false;
    const language = isUiLanguage(person.language) ? person.language : UI_SOURCE_LOCALE;
    const { t, ...written } = await createTranslator(language, null);
    return this.mailer.send({
      to: person.email,
      subject: t('mail.resetSubject'),
      lines: [t('mail.hello', { name: person.name }), t('mail.resetText'), t('mail.resetIgnore')],
      link: { label: t('mail.resetButton'), url: link },
      written,
    });
  }
}
