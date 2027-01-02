import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Device } from '@raylinea/contracts';
import type { EventType } from '@raylinea/domain';
import {
  type EventActor,
  type RequestTrace,
  type SignedIn,
  systemActor,
} from '../../common/auth/actor';
import { hashSecret, randomSecret } from '../../common/auth/secrets';
import { SessionReader } from '../../common/auth/session-reader';
import { CompanyDb } from '../../common/db/company-db';
import { hadSince, recordEvent } from '../../common/events/event.repository';
import { AccountsAdminRepository, type Person } from './accounts.admin.repository';
import { type Session, SessionsAdminRepository } from './sessions.admin.repository';

/** Asked twice in an hour, the team is told once. */
const ASKED_AGAIN_MS = 3_600_000;

/** A session just opened: its secret goes into the cookie and nowhere else. */
export interface OpenedSession {
  readonly secret: string;
  readonly signedIn: SignedIn;
}

export function deviceOf(session: Session, currentId: string | null): Device {
  return {
    id: session.id,
    device: session.device,
    address: session.address,
    region: session.region,
    signedInAt: session.createdAt.toISOString(),
    lastSeenAt: session.lastSeenAt.toISOString(),
    isThis: session.id === currentId,
  };
}

/** Opens, lists and ends sessions. */
@Injectable()
export class SessionsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(SessionsAdminRepository) private readonly sessions: SessionsAdminRepository,
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(SessionReader) private readonly reader: SessionReader,
    @Inject(CompanyDb) private readonly db: CompanyDb,
  ) {}

  /** Signs a person in on a new device, in the company they used last. */
  async open(personId: string, trace: RequestTrace): Promise<OpenedSession> {
    const [company] = await this.accounts.companiesOf(personId);
    const secret = randomSecret();
    await this.sessions.open({
      personId,
      tokenHash: hashSecret(secret),
      companyId: company?.id ?? null,
      device: trace.device,
      address: trace.address,
      region: trace.region,
    });
    const signedIn = await this.reader.readSecret(secret, trace);
    if (signedIn === null) throw new Error('a session just opened is not there');
    return { secret, signedIn };
  }

  /** The same session, read again after it entered a company or began to act as somebody. */
  async reread(secret: string | null, trace: RequestTrace): Promise<SignedIn> {
    const signedIn = secret === null ? null : await this.reader.readSecret(secret, trace);
    if (signedIn === null) throw new Error('a session in use is not there');
    return signedIn;
  }

  async list({ personId, sessionId }: SignedIn): Promise<Device[]> {
    return (await this.sessions.of(personId)).map((session) => deviceOf(session, sessionId));
  }

  async end(signedIn: SignedIn): Promise<void> {
    await this.sessions.end(signedIn.personId, signedIn.sessionId);
    await this.note(signedIn, 'auth.signedOut');
  }

  async endOne(signedIn: SignedIn, sessionId: string): Promise<void> {
    const device = await this.sessions.end(signedIn.personId, sessionId);
    if (device === null) throw new NotFoundException('This device is not signed in.');
    await this.note(signedIn, 'auth.deviceSignedOut', { endedDevice: device });
  }

  async endAll(signedIn: SignedIn): Promise<void> {
    await this.sessions.endAll(signedIn.personId);
    await this.note(signedIn, 'auth.signedOutEverywhere');
  }

  /** What a person did at the door, in the log of the company they work in now. */
  async note(
    { actor }: SignedIn,
    type: EventType,
    facts: Readonly<Record<string, string>> = {},
  ): Promise<void> {
    if (actor === null) return;
    await this.db.write(actor.companyId, (tx) =>
      recordEvent(tx, actor, { type, subject: { id: actor.memberId, label: actor.name }, facts }),
    );
  }

  /**
   * Somebody asks for a new password and no mail can go to them. Nobody has proved yet who asks, so it is
   * no act of the person; an owner is left out, because nobody else in a company opens their login.
   */
  async noteForgotten(person: Person, trace: RequestTrace): Promise<void> {
    for (const { id, memberId, isOwner } of await this.accounts.companiesOf(person.id)) {
      if (isOwner) continue;
      await this.db.write(id, async (tx) => {
        const since = new Date(Date.now() - ASKED_AGAIN_MS);
        if (await hadSince(tx, id, 'auth.passwordForgotten', memberId, since)) return;
        await recordEvent(
          tx,
          { ...systemActor(id), trace },
          { type: 'auth.passwordForgotten', subject: { id: memberId, label: person.name } },
        );
      });
    }
  }

  /** What a person did with their login: a line in each of their companies. */
  async noteInEach(
    personId: string,
    type: EventType,
    trace: RequestTrace,
    facts: Readonly<Record<string, string>> = {},
  ): Promise<void> {
    const person = await this.accounts.byId(personId);
    for (const { id, memberId, role } of await this.accounts.companiesOf(personId)) {
      const name = person?.name ?? null;
      const actor: EventActor = {
        kind: 'person',
        companyId: id,
        memberId,
        name,
        roleName: role.name ?? role.preset,
        acting: null,
        trace,
      };
      await this.db.write(id, (tx) =>
        recordEvent(tx, actor, { type, subject: { id: memberId, label: name }, facts }),
      );
    }
  }
}
