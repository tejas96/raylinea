import type { StudioStanding } from '../authz/rights';
import type { RolePreset } from '../authz/roles';
import type { UiLanguage } from '../format/languages';
import type { MeasurementSystem } from '../format/pack';
import type { OnboardingStep } from '../tenancy/onboarding-steps';
import type { OtpVerifyOutcome } from './login-state';

/**
 * The session as both platforms READ it — the flow view-model, kept
 * here beside the lifetimes `session-policy.ts` decides. The STORE that produces a snapshot is
 * `packages/data`'s (a session store is data access); these are the shapes its readers
 * branch on, so a screen never learns the session's vocabulary from the layer that fetches it.
 *
 * `HeldWorkSummary` travels with `PendingSwitch` because it is part of what the switch asks the
 * person. The PORT that reads it — `HeldWork`, with its promises — stays in `packages/data`:
 * this package holds no storage.
 */

/**
 * What a device still holds for a user that has not reached the server: captured
 * work waiting to upload. The sign-in flow consults it before it lets a DIFFERENT user in, so
 * the person whose work would be lost is told first. No capture feature has landed, so the
 * default answers empty; the first task that holds a capture implements this and the warning
 * gains its count. The studio's change a lost login turned away is held for its own person, and
 * no switch takes it, so it is none of this.
 */
export interface HeldWorkSummary {
  readonly count: number;
  readonly capturedByUserId: string;
  readonly capturedAt: string;
}

export type SessionStatus = 'checking' | 'anonymous' | 'authenticated';

/**
 * The three phases both navigators partition the session into: `booting` while the store is
 * still asking who the cookies belong to, `signedIn` once a session is settled, `signedOut` for
 * the anonymous visitor AND the sign-in beat — the door stays mounted while its done step plays.
 */
export type SessionPhase = 'booting' | 'signedOut' | 'signedIn';

export interface SessionUser {
  id: string;
  name: string;
  /** Empty for a person of a connected product that sent no phone. */
  phoneE164: string;
  /** The person's own interface language — what the i18n provider follows. */
  interfaceLanguage: UiLanguage;
  /** The person's own measurement preference, seeded from the market at signup. */
  unitPreference: MeasurementSystem;
  /**
   * The studio's drawing helpers the person turned off. A helper name this
   * build does not know is kept, and turns nothing off.
   */
  studioHelpersOff: readonly string[];
  /** Null until a company exists — the signup that resumes at the company step. */
  tenant: {
    id: string;
    roles: readonly RolePreset[];
    /** Said of a person of a connected product, who holds no role of ours. */
    studio?: StudioStanding;
  } | null;
}

/**
 * A different user verified on a device still holding another user's work: the
 * switch waits here until the person whose work is named confirms it, and no data of the new
 * user loads before then.
 */
export interface PendingSwitch {
  readonly previousUserId: string;
  readonly heldWork: HeldWorkSummary;
  readonly next: SessionUser;
}

/**
 * Which door a code is verified on. The sign-in door signs the person straight in; the signup
 * door holds a number that already has a company back as a `KnownAccount`, so the
 * person chooses before anything of that account loads.
 */
export type SignInDoor = 'sign-in' | 'signup';

/**
 * The signup door verified a number that already has a company: the server session is
 * open, but the snapshot waits here — anonymous — until the person chooses to enter that account
 * or to leave it and start again with another number. Nothing of the account loads before then.
 */
export interface KnownAccount {
  readonly next: SessionUser;
}

/**
 * Why an app that lends a page its sign-in lends none. `not-now` ends nothing: the page waits, as it
 * does with no internet.
 */
export const TOKEN_REFUSALS = ['signed-out', 'no-right', 'not-now'] as const;
export type TokenRefusal = (typeof TOKEN_REFUSALS)[number];

/**
 * Why the server stopped a session this device held. The SERVER names it — only it
 * knows a membership was deactivated — so a device never guesses: `access-removed` only when the
 * company removed this person (`S1.wrong.4`), `signed-out` for everything else (their own sign-out,
 * "sign out everywhere", another tab, an expiry).
 */
export type SessionLoss = 'access-removed' | 'signed-out';

/**
 * The company removed this person's access (`S1.wrong.4`). Found while signed in, the snapshot
 * stays `authenticated` with this set — the person held in the shell, which says so — until they
 * sign out; found by the boot check, it is `anonymous`, at the door. `tenantId` is null when the
 * removal was found by the boot check, before the device knew who was signed in.
 */
export interface EndedAccess {
  readonly tenantId: string | null;
}

/**
 * A login that ended without this person pressing *Sign out* here: it ran out, or another tab or
 * device ended it. The door says so, and what this device held for them waits for them alone.
 */
export interface LostLogin {
  readonly userId: string;
}

export interface SessionSnapshot {
  status: SessionStatus;
  user: SessionUser | null;
  switch: PendingSwitch | null;
  known: KnownAccount | null;
  /**
   * The boot check found a live session on this device — the person is BACK, not newly signed
   * in — which is what a resumed signup greets. False once a code verifies here.
   */
  restored: boolean;
  /**
   * The home the person switched to for THIS session, or null for the ladder's. Held in
   * memory only and gone with the session, so the next sign-in lands on the ladder's home again.
   */
  chosenHome: RolePreset | null;
  /**
   * The setup steps the person went past without an answer saved. Held in memory only and gone
   * with the session, so the next sign-in asks for each again.
   */
  setupPutOff: readonly OnboardingStep[];
  /** Set when the server removed this person's access: held while signed in, else at the door. */
  ended: EndedAccess | null;
  /** Set at the door while the login that was open here was lost, not left; the next sign-in clears it. */
  lost: LostLogin | null;
  /**
   * The boot check failed for anything but a lost session (a session ends only by its
   * own rules): still `checking`, the cookie untouched, until a retry answers.
   */
  unreachable: boolean;
  /**
   * The person's own preferences whose last save the server refused: each
   * choice stands on screen and the control that made it says so, every refused control at once.
   * Memory only; a save of that preference that lands drops it, and a sign-in or sign-out clears
   * them all.
   */
  refusedPreferences: readonly ProfilePreference[];
}

/** The person's own preferences the session holds and saves through `PATCH /users/me`. */
export type ProfilePreference = 'language' | 'units' | 'studio';

/**
 * How a code check ended, with the tries left ON THIS CODE — counted on the device, because the
 * challenge is this device's and a resend mints a new one; the server's count is the one that
 * invalidates, this one is the one that speaks ("3 tries left on this code").
 */
export interface OtpVerifyResult {
  readonly outcome: OtpVerifyOutcome;
  readonly triesLeft: number;
}
