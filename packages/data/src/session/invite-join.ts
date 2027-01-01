import type {
  InviteJoinOutcome,
  InviteJoinResult,
  OtpVerifyOutcome,
  SessionUser,
} from '@raylinea/domain';
import type { InvitationRepository } from '../invitation/repository';
import { codeOf, userOf } from './wire-answers';

/** A code checked against the challenge the store opened: the account it proves, or the refusal. */
export type CodeCheck =
  | { readonly kind: 'verified'; readonly user: SessionUser }
  | {
      readonly kind: 'refused';
      readonly outcome: Exclude<OtpVerifyOutcome, 'verified'>;
      readonly triesLeft: number;
    };

/** What the store lends the join: the code check that admits nothing, and the admission itself. */
export interface InviteJoinDeps {
  readonly invitation: InvitationRepository;
  checkCode(code: string): Promise<CodeCheck>;
  admit(user: SessionUser): void;
}

export interface InviteJoin {
  joinWithInvite(token: string, code: string): Promise<InviteJoinResult>;
  retryJoin(token: string): Promise<InviteJoinOutcome>;
}

/**
 * The invite's one act: the code, then the join, and only then the session. A verified
 * number with no company is admitted nowhere — admitted first, it would land on company signup
 * (`landingFor`) before the membership exists. So the verified account waits here, unadmitted,
 * until the accept answers: a member's session is admitted, and a join that fails keeps the
 * account held for `retryJoin`, which sends the accept alone.
 */
export function createInviteJoin(deps: InviteJoinDeps): InviteJoin {
  let verified: SessionUser | null = null;

  /** `CONFLICT` is a person already on that team: the verified account is theirs to enter. */
  const accept = async (token: string): Promise<InviteJoinOutcome> => {
    try {
      verified = userOf(await deps.invitation.accept(token));
      deps.admit(verified);
      verified = null;
      return 'joined';
    } catch (error) {
      const code = codeOf(error);
      if (code === 'INVITE_EXPIRED') {
        verified = null;
        return 'expired';
      }
      if (code === 'CONFLICT' && verified !== null) {
        deps.admit(verified);
        verified = null;
        return 'joined';
      }
      return 'failed';
    }
  };

  return {
    async joinWithInvite(token, code) {
      const check = await deps.checkCode(code);
      if (check.kind === 'refused') {
        return { step: 'code', outcome: check.outcome, triesLeft: check.triesLeft };
      }
      verified = check.user;
      return { step: 'join', outcome: await accept(token) };
    },
    retryJoin(token) {
      return verified === null ? Promise.resolve('failed') : accept(token);
    },
  };
}
