import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { Invitation, InviteRequest, SentInvitation } from '@raylinea/contracts';
import { INVITE_LINK_LIFE_MS, type UiLanguage } from '@raylinea/domain';
import { createTranslator } from '@raylinea/i18n';
import {
  type Actor,
  ownIdOf,
  type RequestTrace,
  type SignedIn,
  systemActor,
} from '../../common/auth/actor';
import { hashPassword } from '../../common/auth/passwords';
import { hashSecret, randomSecret } from '../../common/auth/secrets';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb } from '../../common/db/company-db';
import { refuse, refuseConflict, refuseOver } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { MAILER, type Mailer } from '../../common/mail/mail.port';
import { NoticeRules } from '../../common/notices/notice-rules';
import { secretLink } from '../../common/web-links';
import {
  AccountsAdminRepository,
  type NewPerson,
  type Person,
  SessionsAdminRepository,
  SessionsService,
} from '../auth/auth.public';
import { FileService } from '../file/file.public';
import { lockRole, refuseBeyond, roleLabel } from '../role/role.public';
import { InvitationAdminRepository } from './invitation.admin.repository';
import {
  addInvitation,
  changeInvitation,
  type InvitationRow,
  isMember,
  lastRoleGiven,
  listInvitations,
  lockInvitation,
  takeExpired,
} from './invitation.repository';
import { contactOf, isVouched, refuseRole } from './team.rules';

export interface Accept {
  readonly token: string;
  readonly name?: string;
  readonly password?: string;
  readonly language?: UiLanguage;
}

const idOf = (fact: unknown) => (typeof fact === 'string' ? fact : null);

/** The links that bring people in. */
@Injectable()
export class InvitationService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(InvitationAdminRepository) private readonly invites: InvitationAdminRepository,
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(SessionsAdminRepository) private readonly sessions: SessionsAdminRepository,
    @Inject(SessionsService) private readonly opener: SessionsService,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(FileService) private readonly files: FileService,
  ) {}

  onModuleInit(): void {
    this.notices.register({
      name: 'team.joined',
      kind: 'team.joined',
      types: ['team.joined'],
      to: async ({ facts }) => [idOf(facts.invitedById)],
    });
    this.notices.register({
      name: 'team.inviteExpired',
      kind: 'team.inviteExpired',
      types: ['team.inviteExpired'],
      to: async ({ facts }) => [idOf(facts.invitedById)],
    });
    this.clock.register({
      name: 'team.expireInvites',
      every: 'hour',
      due: (now) => this.invites.withExpired(now),
      run: (companyId, now) =>
        this.db.write(companyId, async (tx) => {
          for (const { id, name, invitedBy } of await takeExpired(tx, companyId, now)) {
            await recordEvent(tx, systemActor(companyId), {
              type: 'team.inviteExpired',
              subject: { id, label: name },
              facts: { invitedById: invitedBy },
            });
          }
        }),
    });
  }

  list(actor: Actor): Promise<{ items: Invitation[]; lastRoleId: string | null }> {
    return this.db.read(actor.companyId, async (tx) => ({
      items: (await listInvitations(tx, actor.companyId)).map(wireOf),
      lastRoleId: await lastRoleGiven(tx, actor.companyId, ownIdOf(actor)),
    }));
  }

  async invite(actor: Actor, sent: InviteRequest): Promise<SentInvitation> {
    const { companyId } = actor;
    const contact = contactOf(sent);
    const secret = randomSecret();
    const row = await this.db.write(companyId, async (tx) => {
      const role = await lockRole(tx, companyId, sent.roleId);
      refuseRole(actor, role);
      if (await isMember(tx, companyId, contact)) {
        return refuseMember();
      }
      const id = await addInvitation(tx, {
        tenantId: companyId,
        name: sent.name,
        ...contact,
        roleId: role.id,
        invitedBy: ownIdOf(actor),
        createdAt: new Date(),
        ...freshLink(secret),
      });
      await recordEvent(tx, actor, {
        type: 'team.invited',
        subject: { id, label: sent.name },
        facts: { role: roleLabel(role) },
      });
      return lockInvitation(tx, companyId, id);
    });
    return this.send(actor, row, secret);
  }

  async renew(actor: Actor, id: string): Promise<SentInvitation> {
    const { companyId } = actor;
    const secret = randomSecret();
    const row = await this.db.write(companyId, async (tx) => {
      const before = await lockInvitation(tx, companyId, id);
      refuseBeyond(actor, before.role.rights);
      // Who renews it stands for it from now on.
      await changeInvitation(tx, companyId, id, {
        ...freshLink(secret),
        invitedBy: ownIdOf(actor),
        expiryToldAt: null,
      });
      await recordEvent(tx, actor, {
        type: 'team.inviteRenewed',
        subject: { id, label: before.invitation.name },
      });
      return lockInvitation(tx, companyId, id);
    });
    return this.send(actor, row, secret);
  }

  revoke(actor: Actor, id: string): Promise<void> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const { invitation } = await lockInvitation(tx, companyId, id);
      await changeInvitation(tx, companyId, id, { revokedAt: new Date() });
      await recordEvent(tx, actor, {
        type: 'team.inviteRevoked',
        subject: { id, label: invitation.name },
      });
    });
  }

  /** What the page of the link shows, and what the visitor has to do there. */
  async open(token: string, signedIn: SignedIn | null) {
    const found = await this.invites.byToken(hashSecret(token), new Date());
    if (found === null) return refuseOver();
    const { invitation, role, companyName, logoFileId, sender } = found;
    return {
      companyName,
      companyLogoUrl: await this.files.shownUrl(invitation.tenantId, logoFileId),
      invitedByName: sender.name,
      name: invitation.name,
      email: invitation.email,
      phoneE164: invitation.phoneE164,
      role: { id: role.id, name: role.name, preset: role.preset },
      next: await this.nextOf(invitation, signedIn),
    };
  }

  private async nextOf(invitation: InvitationRow['invitation'], signedIn: SignedIn | null) {
    if (signedIn !== null) {
      const isIn = await this.invites.worksIn(invitation.tenantId, signedIn.personId);
      return isIn ? ('member' as const) : ('join' as const);
    }
    const hasAccount = await this.accounts.isTaken(invitation);
    return hasAccount ? ('signIn' as const) : ('choosePassword' as const);
  }

  /** The secret of a new session, or `null` for a person whose session goes on in the company. */
  async accept(
    sent: Accept,
    signedIn: SignedIn | null,
    trace: RequestTrace,
  ): Promise<string | null> {
    const tokenHash = hashSecret(sent.token);
    const found = await this.invites.byToken(tokenHash, new Date());
    if (found === null) return refuseOver();
    const joiner =
      signedIn === null
        ? await this.newcomer(sent, found.invitation)
        : await this.accounts.byId(signedIn.personId);
    if (joiner === null) return refuseOver();
    const accepted = await this.invites.accept(tokenHash, joiner, trace);
    if (accepted === 'over') return refuseOver();
    if (accepted === 'taken') return refuseTaken();
    if (accepted === 'member') return refuseMember();
    this.db.start(accepted.outboxIds);
    if (signedIn !== null) {
      await this.sessions.enter(signedIn.sessionId, accepted.companyId);
      return null;
    }
    return (await this.opener.open(accepted.personId, trace)).secret;
  }

  private async newcomer(
    { name, password, language }: Accept,
    invitation: InvitationRow['invitation'],
  ): Promise<Person | NewPerson> {
    const { email, phoneE164 } = invitation;
    if (await this.accounts.isTaken(invitation)) return refuseTaken();
    if (password === undefined) return refuse('PASSWORD_MISSING', 'Choose a password first.');
    return {
      name: name ?? invitation.name,
      email,
      phoneE164,
      passwordHash: await hashPassword(password),
      language: language ?? 'en',
    };
  }

  private async send(actor: Actor, row: InvitationRow, secret: string): Promise<SentInvitation> {
    const link = secretLink('invite', secret);
    return {
      invitation: wireOf(row),
      secret: {
        link,
        expiresAt: row.invitation.expiresAt.toISOString(),
        isMailed: await this.mail(actor, row, link),
      },
    };
  }

  /** In the language of who invites: the other person's is not known yet. */
  private async mail(
    actor: Actor,
    { invitation: { email, name }, companyName: company, sender }: InvitationRow,
    link: string,
  ): Promise<boolean> {
    if (email === null || !this.mailer.isSet) return false;
    const { t, ...written } = await createTranslator(actor.language, null);
    return this.mailer.send({
      to: email,
      subject: t('mail.inviteSubject', { company }),
      lines: [t('mail.hello', { name }), t('mail.inviteText', { inviter: sender.name, company })],
      link: { label: t('mail.inviteButton', { company }), url: link },
      written,
    });
  }
}

function freshLink(secret: string) {
  const now = new Date();
  return {
    tokenHash: hashSecret(secret),
    renewedAt: now,
    expiresAt: new Date(now.getTime() + INVITE_LINK_LIFE_MS),
  };
}

function refuseTaken(): never {
  return refuseConflict('LOGIN_TAKEN', 'There is an account already. Sign in to join.');
}

function refuseMember(): never {
  return refuseConflict('ALREADY_MEMBER', 'This person is in the company already.');
}

function wireOf(row: InvitationRow): Invitation {
  const { invitation, role, sender } = row;
  return {
    id: invitation.id,
    name: invitation.name,
    email: invitation.email,
    phoneE164: invitation.phoneE164,
    role: { id: role.id, name: role.name, preset: role.preset },
    invitedByName: sender.name,
    sentAt: invitation.renewedAt.toISOString(),
    expiresAt: invitation.expiresAt.toISOString(),
    isExpired: invitation.expiresAt.getTime() <= Date.now() || !isVouched(row),
  };
}
