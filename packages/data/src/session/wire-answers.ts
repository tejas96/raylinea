import type {
  PlatformKind,
  ProviderSignIn,
  SessionProjection,
  StudioSession,
} from '@raylinea/contracts';
import {
  type GoogleOutcome,
  type GoogleToken,
  type OtpRequestOutcome,
  type OtpVerifyOutcome,
  type SessionUser,
  type StudioStanding,
  uiLanguageOrSource,
} from '@raylinea/domain';
import { ApiError } from '../errors/errors';

/**
 * The wire's refusal codes (`packages/contracts/src/auth.ts`), each to the one word the door
 * renders a frame for. A code the wire did not name is `failed` — never guessed from a message.
 */
export const REQUEST_OUTCOME_BY_CODE: Record<string, OtpRequestOutcome> = {
  OTP_COOLDOWN: 'cooldown',
  OTP_CAPPED: 'capped',
  OTP_LOCKED: 'locked',
  OTP_DELIVERY_FAILED: 'delivery-failed',
};
export const VERIFY_OUTCOME_BY_CODE: Record<string, Exclude<OtpVerifyOutcome, 'verified'>> = {
  OTP_MISMATCH: 'mismatch',
  OTP_EXPIRED: 'expired',
  OTP_INVALIDATED: 'invalidated',
  OTP_LOCKED: 'locked',
};
/** The Google door's own refusals; every other one it answers renders the one failure frame. */
export const GOOGLE_OUTCOME_BY_CODE: Record<string, GoogleOutcome> = {
  ...VERIFY_OUTCOME_BY_CODE,
  LOGIN_NOT_LINKED: 'not-linked',
  LOGIN_PHONE_TAKEN: 'phone-taken',
};
export function codeOf(error: unknown): string {
  return error instanceof ApiError ? error.code : '';
}

/** The wire's Google request: an optional field is left out, never sent as undefined. */
export function googleSignInBody(
  token: GoogleToken,
  platform: PlatformKind,
  link: ProviderSignIn['link'],
): ProviderSignIn {
  return {
    idToken: token.idToken,
    platform,
    ...(token.nonce === null ? {} : { nonce: token.nonce }),
    ...(link === undefined ? {} : { link }),
  };
}

/** The company a person acts in, and what they are in it: our roles, or what a connected product says of them. */
function tenantOf(membership: SessionProjection['membership'] | StudioSession['membership']) {
  if (membership === null) return null;
  if ('roles' in membership) return { id: membership.tenantId, roles: membership.roles };
  const { tenantId, access, seesAll, paused } = membership;
  // A word this build does not know changes nothing: the person looks.
  const studio: StudioStanding = {
    access: access === 'editor' ? 'editor' : 'viewer',
    seesAll,
    paused,
  };
  return { id: tenantId, roles: [], studio };
}

export function userOf({ actor, membership }: SessionProjection | StudioSession): SessionUser {
  return {
    id: actor.userId,
    name: actor.displayName,
    phoneE164: actor.phoneE164 ?? '',
    interfaceLanguage: uiLanguageOrSource(actor.interfaceLanguage),
    unitPreference: actor.unitPreference,
    studioHelpersOff: actor.studioHelpersOff,
    tenant: tenantOf(membership),
  };
}
