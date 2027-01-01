import type { OtpVerifyOutcome } from './login-state';

/**
 * How a join ended after the code was right: `joined` — a member, or one already (the verified
 * session is handed in either way); `expired` — the invite ran out between the read and the join;
 * `failed` — nothing joined, and the invite still works.
 */
export type InviteJoinOutcome = 'joined' | 'expired' | 'failed';

/** A join's answer: the code's own refusal, the door's to draw, or how the join itself ended. */
export type InviteJoinResult =
  | {
      readonly step: 'code';
      readonly outcome: Exclude<OtpVerifyOutcome, 'verified'>;
      readonly triesLeft: number;
    }
  | { readonly step: 'join'; readonly outcome: InviteJoinOutcome };
