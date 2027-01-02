import { Inject, Injectable } from '@nestjs/common';
import {
  isUiLanguage,
  mayActAs,
  mayLookAs,
  type Permissions,
  permissionsAs,
  permissionsOf,
  permissionsShared,
  SESSION_LIFE_MS,
  SESSION_MARK_EVERY_MS,
  UI_SOURCE_LOCALE,
  type UiLanguage,
} from '@raylinea/domain';
import type { Request } from 'express';
import { CompanyDb } from '../db/company-db';
import { marketOf } from '../db/company-market';
import { recordEvent } from '../events/event.repository';
import { type Actor, type Looking, type RequestTrace, type SignedIn, traceOf } from './actor';
import { sessionSecretOf } from './cookies';
import { hashSecret } from './secrets';
import { type OpenSession, SessionAdminRepository } from './session.admin.repository';

type Member = NonNullable<OpenSession['member']>;
type Role = NonNullable<OpenSession['role']>;
type Company = NonNullable<OpenSession['company']> & NonNullable<OpenSession['profile']>;

interface Seat {
  readonly member: Member;
  readonly role: Role;
}

function seatOf(member: Member | null, role: Role | null): Seat | null {
  return member === null || role === null ? null : { member, role };
}

/** The teammate as whom the person works, or whose app they look at, while the rules still let them. */
function actingSeat(own: Seat, row: OpenSession): Seat | null {
  const seat = seatOf(row.actingMember, row.actingRole);
  // Ended once, it stays ended, also when the right comes back: the person begins it anew.
  if (seat === null || seat.member.offAt !== null || row.session.actingEndedAt !== null)
    return null;
  const mine = permissionsOf(own.role, own.member.isOwner);
  const theirs = permissionsOf(seat.role, seat.member.isOwner);
  const teammate = { isOwner: seat.member.isOwner, rights: theirs.rights };
  const may = row.session.isLooking ? mayLookAs : mayActAs;
  return may(mine.rights, teammate) ? seat : null;
}

/** A look gives no right that the person lacks. The pages are those that the other one sees. */
const lookedAt = (mine: Permissions, theirs: Permissions): Permissions => ({
  ...permissionsShared(mine, theirs),
  hiddenPages: theirs.hiddenPages,
});

/** Whose app the person looks at, while they only look. */
function lookingOf(
  own: Seat,
  acting: Seat | null,
  { session, lookingRole }: OpenSession,
): Looking | null {
  if (!session.isLooking || session.actingEndedAt !== null) return null;
  if (acting !== null) return { kind: 'member', name: acting.member.name };
  const mayLook = lookingRole !== null && mayLookAtRole(own, lookingRole);
  return mayLook ? { kind: 'role', name: lookingRole.name } : null;
}

const mayLookAtRole = (own: Seat, role: Role) =>
  mayLookAs(permissionsOf(own.role, own.member.isOwner).rights, {
    isOwner: role.preset === 'owner',
  });

/** Whether the person worked or looked as somebody, and may not any more. */
function hasActingEnded(own: Seat, row: OpenSession): boolean {
  const { session, lookingRole } = row;
  if (session.worksAs === null) return false;
  if (session.actingEndedAt !== null) return true;
  const isAtRole = session.isLooking && lookingRole !== null && mayLookAtRole(own, lookingRole);
  return actingSeat(own, row) === null && !isAtRole;
}

function actorIn(
  company: Company,
  own: Seat,
  row: OpenSession,
  language: UiLanguage,
  trace: RequestTrace,
): Actor {
  const acting = actingSeat(own, row);
  const looking = lookingOf(own, acting, row);
  const { member } = acting ?? own;
  // A look at a role is the own seat with that role on it.
  const role = looking?.kind === 'role' && row.lookingRole ? row.lookingRole : (acting ?? own).role;
  const isOwner = member.isOwner && looking === null;
  const mine = permissionsOf(own.role, own.member.isOwner);
  const theirs = permissionsOf(role, isOwner);
  return {
    kind: 'person',
    companyId: company.id,
    memberId: member.id,
    name: member.name,
    role: { id: role.id, name: role.name, preset: role.preset },
    roleName: role.name ?? role.preset,
    acting: acting === null ? null : { memberId: own.member.id, name: own.member.name },
    trace,
    isOwner,
    givesTo: isOwner ? null : role.givesTo,
    looking,
    ...(looking === null ? permissionsAs(mine, theirs) : lookedAt(mine, theirs)),
    grants: permissionsShared(mine, theirs),
    language,
    ...marketOf(company),
    currencyCode: company.currencyCode,
    timeZone: company.timeZone,
  };
}

/** Who sends a request, read from its session cookie. */
@Injectable()
export class SessionReader {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(SessionAdminRepository) private readonly sessions: SessionAdminRepository,
    @Inject(CompanyDb) private readonly db: CompanyDb,
  ) {}

  async read(req: Request): Promise<SignedIn | null> {
    const secret = sessionSecretOf(req);
    return secret === null ? null : this.readSecret(secret, traceOf(req));
  }

  /** The same for a session that was opened in this request and has no cookie yet. */
  async readSecret(secret: string, trace: RequestTrace): Promise<SignedIn | null> {
    const now = new Date();
    const row = await this.sessions.open(hashSecret(secret), now);
    if (row === null) return null;
    await this.keepAlive(row, trace, now);
    const own = seatOf(row.member, row.role);
    const language = isUiLanguage(row.person.language) ? row.person.language : UI_SOURCE_LOCALE;
    const actor =
      own === null || row.company === null || row.profile === null
        ? null
        : actorIn({ ...row.company, ...row.profile }, own, row, language, trace);
    const hasEnded = own !== null && hasActingEnded(own, row);
    if (hasEnded && actor !== null) await this.noteEnded(row, actor, now);
    return {
      personId: row.person.id,
      personName: row.person.name,
      language,
      sessionId: row.session.id,
      trace,
      mustChoosePassword: row.person.temporaryPasswordBy !== null,
      ownMemberId: own?.member.id ?? null,
      actingEnded: hasEnded ? { name: row.actingMember?.name ?? null } : null,
      actor,
    };
  }

  /** The log has an end to it, also when nobody pressed "Stop". */
  private async noteEnded({ session, actingMember }: OpenSession, actor: Actor, now: Date) {
    if (session.actingEndedAt !== null || !(await this.sessions.endActing(session.id, now))) return;
    if (session.isLooking) return;
    await this.db.write(actor.companyId, (tx) =>
      recordEvent(tx, actor, {
        type: 'auth.actingEnded',
        subject: { id: actor.memberId, label: actor.name },
        facts: { as: actingMember?.name ?? null },
      }),
    );
  }

  private async keepAlive(
    row: OpenSession,
    { address, region }: RequestTrace,
    now: Date,
  ): Promise<void> {
    if (now.getTime() - row.session.lastSeenAt.getTime() < SESSION_MARK_EVERY_MS) return;
    const expiresAt = new Date(now.getTime() + SESSION_LIFE_MS);
    await this.sessions.markSeen(row.session.id, row.member?.id ?? null, now, {
      ...{ expiresAt, address, region },
    });
  }
}
