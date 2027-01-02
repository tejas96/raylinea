import { HttpStatus, Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { ProfileChange } from '@raylinea/contracts';
import { changesBetween, DELETION_WAIT_MS, emailOf } from '@raylinea/domain';
import type { Actor, SignedIn } from '../../common/auth/actor';
import { TryLimit } from '../../common/auth/tries';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb } from '../../common/db/company-db';
import { unlessTaken } from '../../common/db/duplicate';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse, refuseConflict } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import {
  AccountsAdminRepository,
  PasswordsService,
  type Person,
  SessionsService,
} from '../auth/auth.public';
import { FileService, hangFile } from '../file/file.public';
import { ProfileAdminRepository } from './profile.admin.repository';
import { changeOwn, lockOwn } from './profile.repository';

/** The person behind the session, also while they act as a teammate: nobody changes another's login. */
@Injectable()
export class ProfileService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(ProfileAdminRepository) private readonly profiles: ProfileAdminRepository,
    @Inject(PasswordsService) private readonly passwords: PasswordsService,
    @Inject(SessionsService) private readonly opener: SessionsService,
    @Inject(FileService) private readonly files: FileService,
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(TryLimit) private readonly tries: TryLimit,
  ) {}

  onModuleInit(): void {
    this.clock.register({
      name: 'profile.erase',
      every: 'hour',
      sweep: (now) => this.erase(now),
      sweepOne: (now, companyId) => this.erase(now, companyId),
    });
    this.clock.register({
      name: 'profile.clearSessions',
      every: 'hour',
      sweep: async (now) => {
        await this.profiles.clearOver(now);
        await this.tries.clear();
      },
    });
  }

  private async erase(now: Date, only?: string): Promise<void> {
    for (const personId of await this.profiles.dueForDeletion(now, only)) {
      for (const { companyId, photoFileId } of await this.profiles.erase(personId, now)) {
        await this.files.remove(companyId, photoFileId);
      }
    }
  }

  async change(signedIn: SignedIn, sent: ProfileChange): Promise<void> {
    const { name, mutedNotices, browserNotices, mailNotices, putAway, ...looks } = sent;
    if (Object.values(looks).some((value) => value !== undefined)) {
      await this.accounts.change(signedIn.personId, looks);
    }
    const person = await this.personOf(signedIn);
    if (name !== undefined && name !== person.name) {
      await this.writeDetails(signedIn, person, { name });
    }
    const { actor, ownMemberId } = signedIn;
    const lists = Object.entries({ mutedNotices, browserNotices, mailNotices, putAway }).flatMap(
      ([list, names]) => (names === undefined ? [] : [[list, [...new Set<string>(names)]]]),
    );
    if (lists.length === 0 || actor === null || ownMemberId === null) return;
    // What the screen shows then is the teammate's list: saved, it would take the place of one's own.
    if (actor.acting !== null) {
      throw new ContractException(
        'FORBIDDEN',
        'Work as yourself to change this.',
        HttpStatus.FORBIDDEN,
      );
    }
    await this.db.write(actor.companyId, (tx) =>
      changeOwn(tx, actor.companyId, ownMemberId, Object.fromEntries(lists)),
    );
  }

  async changeLogin(
    signedIn: SignedIn,
    sent: {
      readonly email: string | null;
      readonly phoneE164: string | null;
      readonly password: string;
    },
  ): Promise<void> {
    const email = sent.email === null ? null : emailOf(sent.email);
    const { phoneE164 } = sent;
    if (sent.email !== null && email === null) {
      throw new ContractException(
        'VALIDATION_FAILED',
        'Some fields need attention.',
        HttpStatus.BAD_REQUEST,
        [{ path: 'email', issue: 'is not an address' }],
      );
    }
    if (email === null && phoneE164 === null) {
      return refuse('NO_ADDRESS', 'An account needs an email address or a mobile number.');
    }
    const person = await this.passwords.confirm(signedIn, sent.password);
    if (await this.accounts.isTaken({ email, phoneE164 }, person.id)) {
      return refuseTaken();
    }
    await unlessTaken(this.writeDetails(signedIn, person, { email, phoneE164 }), refuseTaken);
  }

  async changePhoto(signedIn: SignedIn, actor: Actor, fileId: string | null): Promise<void> {
    const { companyId } = actor;
    const memberId = signedIn.ownMemberId ?? actor.memberId;
    const old = await this.db.write(companyId, async (tx) => {
      const own = await lockOwn(tx, companyId, memberId);
      if (own.photoFileId === fileId) return null;
      if (fileId !== null) {
        const subject = { kind: 'member', id: memberId } as const;
        await hangFile(tx, companyId, { fileId, kind: 'photo', subject, by: actor.memberId });
      }
      await changeOwn(tx, companyId, memberId, {
        photoFileId: fileId,
        version: own.version + 1,
      });
      await recordEvent(tx, actor, {
        type: 'team.detailsChanged',
        subject: { id: memberId, label: own.name },
        changes: changesBetween({ photoFileId: own.photoFileId }, { photoFileId: fileId }),
      });
      return own.photoFileId;
    });
    if (old !== null) await this.files.remove(companyId, old);
  }

  async askDeletion(signedIn: SignedIn, password: string): Promise<{ deletesAt: string }> {
    const person = await this.passwords.confirm(signedIn, password);
    const owned = (await this.accounts.companiesOf(person.id)).find(({ isOwner }) => isOwner);
    if (owned !== undefined) {
      return refuse('OWNS_COMPANY', 'Hand the company over or delete it first.', {
        company: owned.name,
      });
    }
    // Asked twice, it still ends on the day that the first time said.
    if (person.deleteAfter !== null) return { deletesAt: person.deleteAfter.toISOString() };
    const deletesAt = new Date(Date.now() + DELETION_WAIT_MS).toISOString();
    await this.accounts.change(person.id, { deleteAfter: new Date(deletesAt) });
    const day = deletesAt.slice(0, 'yyyy-mm-dd'.length);
    await this.opener.noteInEach(person.id, 'auth.deletionAsked', signedIn.trace, { day });
    return { deletesAt };
  }

  async cancelDeletion(signedIn: SignedIn): Promise<void> {
    const person = await this.personOf(signedIn);
    if (person.deleteAfter === null) return;
    await this.accounts.change(person.id, { deleteAfter: null });
    await this.opener.noteInEach(person.id, 'auth.deletionCancelled', signedIn.trace);
  }

  private async personOf({ personId }: SignedIn): Promise<Person> {
    const person = await this.accounts.byId(personId);
    if (person === null) throw new Error('a session has no person');
    return person;
  }

  private async writeDetails(
    { trace }: SignedIn,
    person: Person,
    details: { name: string } | { email: string | null; phoneE164: string | null },
  ): Promise<void> {
    const before = { name: person.name, email: person.email, phoneE164: person.phoneE164 };
    const changes = changesBetween(before, details);
    if (Object.keys(changes).length === 0) return;
    this.db.start(await this.profiles.changeDetails(person.id, details, changes, trace));
  }
}

function refuseTaken(): never {
  return refuseConflict('LOGIN_TAKEN', 'Another account has this address or number.');
}
