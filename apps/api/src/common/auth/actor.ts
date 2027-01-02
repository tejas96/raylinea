import { createParamDecorator, type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { ActorKind } from '@raylinea/contracts';
import type { Permissions, RolePreset, UiLanguage } from '@raylinea/domain';
import type { Request } from 'express';

/** Where a request came from, as the log keeps it. */
export interface RequestTrace {
  readonly address: string | null;
  readonly device: string;
  readonly requestId: string;
}

/** Whoever does something in one company: what an event needs to know. */
export interface EventActor {
  readonly kind: ActorKind;
  readonly companyId: string;
  /** The member's id; `null` for a customer and for the product itself. */
  readonly memberId: string | null;
  readonly name: string | null;
  /** The role's own name, or the preset of a ready one. */
  readonly roleName: string | null;
  /** The person who works as this member now. */
  readonly acting: { readonly memberId: string; readonly name: string } | null;
  readonly trace: RequestTrace | null;
}

/** They see the app as somebody else sees it, and write nothing. */
export interface Looking {
  readonly kind: 'member' | 'role';
  readonly name: string | null;
}

/** A signed-in member of a company, with what they may do there. Every service method takes it first. */
export interface Actor extends EventActor, Permissions {
  readonly kind: 'person';
  readonly memberId: string;
  readonly name: string;
  readonly role: { readonly id: string; readonly name: string | null; readonly preset: RolePreset };
  readonly isOwner: boolean;
  /** What they may hand on to anybody: behind the mask of a teammate only what their own role has too. */
  readonly grants: Permissions;
  readonly language: UiLanguage;
  readonly marketCode: string;
  readonly currencyCode: string;
  readonly timeZone: string;
  readonly looking: Looking | null;
}

/** A signed-in person, in a company or in none yet. */
export interface SignedIn {
  readonly personId: string;
  readonly personName: string;
  readonly language: UiLanguage;
  readonly sessionId: string;
  readonly trace: RequestTrace;
  /** Somebody else chose the password: nothing opens until the person chose their own. */
  readonly mustChoosePassword: boolean;
  /** The person's own membership here, also while they act as a teammate. */
  readonly ownMemberId: string | null;
  readonly actor: Actor | null;
}

/** The member who really acts: the one behind the mask, while somebody works as a teammate. */
export const ownIdOf = (actor: Actor): string => actor.acting?.memberId ?? actor.memberId;

/** The product itself: a job of the clock, or a listener. */
export function systemActor(companyId: string): EventActor {
  return {
    kind: 'system',
    companyId,
    memberId: null,
    name: null,
    roleName: null,
    acting: null,
    trace: null,
  };
}

/** A customer who came by a secret link. */
export function customerActor(
  companyId: string,
  name: string | null,
  trace: RequestTrace,
): EventActor {
  return { ...systemActor(companyId), kind: 'customer', name, trace };
}

const KNOWN = new WeakMap<Request, SignedIn>();

/** The guard's answer, kept beside the request and never on it: no body or header can set it. */
export function attachSignedIn(req: Request, signedIn: SignedIn): void {
  KNOWN.set(req, signedIn);
}

/** Whoever holds a session, also with a temporary password: for `me`, signing out and the new password. */
export function findSession(req: Request): SignedIn | null {
  return KNOWN.get(req) ?? null;
}

/** Who is signed in, for a public route. Somebody with a temporary password is a visitor to it. */
export function findSignedIn(req: Request): SignedIn | null {
  const signedIn = findSession(req);
  return signedIn?.mustChoosePassword === true ? null : signedIn;
}

/** The same behind the guard, which lets a temporary password through to `own-password` alone. */
export function signedInOf(req: Request): SignedIn {
  const signedIn = findSession(req);
  if (signedIn === null) throw new UnauthorizedException('Sign in to continue.');
  return signedIn;
}

/** Whoever calls a route of a company. The guard lets nobody else through to one. */
export function actorOf(req: Request): Actor {
  const { actor } = signedInOf(req);
  if (actor === null) throw new UnauthorizedException('Sign in to continue.');
  return actor;
}

const requestOf = (context: ExecutionContext) => context.switchToHttp().getRequest<Request>();

/** `handler(@CurrentActor() actor: Actor)`. */
export const CurrentActor = createParamDecorator((_: unknown, context: ExecutionContext) =>
  actorOf(requestOf(context)),
);

export const CurrentSignedIn = createParamDecorator((_: unknown, context: ExecutionContext) =>
  signedInOf(requestOf(context)),
);

const DEVICE_MAX = 300;

export function traceOf(req: Request): RequestTrace {
  return {
    address: req.ip ?? null,
    device: (req.headers['user-agent'] ?? '').slice(0, DEVICE_MAX),
    requestId: String(req.id),
  };
}
