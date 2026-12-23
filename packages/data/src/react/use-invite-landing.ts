'use client';
import {
  COUNTDOWN_TICK_MS,
  INITIAL_INVITE_LANDING,
  type InviteAskOutcome,
  type InviteDeclineOutcome,
  type InviteJoinResult,
  type InviteLandingEvent,
  type InviteLandingFrame,
  type InviteLandingPress,
  type InviteLandingState,
  type InviteRead,
  inviteLandingFrame,
  inviteLandingReducer,
} from '@raylinea/domain';
import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import { answerOf, isUnanswered } from '../errors/errors';
import type { InvitationRepository } from '../invitation/repository';
import { useDataLayer } from './context';

/** The invite landing as both screens consume it (Law 11): the facts, the frame, and the presses. */
export interface InviteLanding {
  readonly state: InviteLandingState;
  readonly frame: InviteLandingFrame;
  typeCode(code: string): void;
  press(control: InviteLandingPress): void;
}

/** A link with no invite behind it, or one the api could not read as a token, is the same dead link. */
const GONE_CODES: ReadonlySet<string> = new Set(['NOT_FOUND', 'VALIDATION_FAILED']);

async function landingRead(
  invitation: InvitationRepository,
  token: string,
  signal: AbortSignal,
): Promise<InviteRead> {
  try {
    const invite = await invitation.landing(token, signal);
    return { kind: invite.status, invite };
  } catch (error) {
    const answer = answerOf(error);
    if (isUnanswered(error) || answer === null) return { kind: 'unread' };
    return GONE_CODES.has(answer.code) ? { kind: 'gone' } : { kind: 'unread' };
  }
}

/** Why an ask did not reach the inviter: withdrawn meanwhile, no answer, or refused. */
function askOutcomeOf(error: unknown): InviteAskOutcome {
  if (isUnanswered(error)) return 'unreached';
  return answerOf(error)?.code === 'NOT_FOUND' ? 'gone' : 'failed';
}

/** Why a decline did not close the link: no invite behind it, not live any more, no answer, or refused. */
function declineOutcomeOf(error: unknown): InviteDeclineOutcome {
  if (isUnanswered(error)) return 'unreached';
  const code = answerOf(error)?.code;
  if (code !== undefined && GONE_CODES.has(code)) return 'gone';
  return code === 'CONFLICT' ? 'stale' : 'failed';
}

/** A press the landing's own reducer hears as the event of the same name. */
type LandingPress = Extract<InviteLandingEvent['type'], InviteLandingPress>;

const LANDING_PRESSES: ReadonlySet<InviteLandingPress> = new Set<LandingPress>([
  'verify',
  'resend',
  'try-again',
  'ask',
  'decline',
  'keep',
  'confirm-decline',
]);

/**
 * The flow for the link's `token`. The reducer decides; this hook only does what it asked
 * for — the read, the code sent on arrival through the session store (so the challenge is the
 * store's, as the door's is), the join, the retry, the ask and the decline — and the
 * once-a-second clock while the resend gap runs. The join admits the session last: the app's
 * navigator then moves the person on by `landingFor`, as after any sign-in.
 */
export function useInviteLanding(token: string, onJoined?: () => void): InviteLanding {
  const { session, repositories } = useDataLayer();
  const { invitation } = repositories;
  const [state, dispatch] = useReducer(inviteLandingReducer, INITIAL_INVITE_LANDING);
  // Called from the join's own answer, not a render: the admitted session can take the screen out
  // of focus, and a navigator may pause an unfocused screen's renders before its effects see the join.
  const joined = useRef(onJoined);
  useLayoutEffect(() => {
    joined.current = onJoined;
  });
  const answerJoin = useCallback((result: InviteJoinResult) => {
    dispatch({ type: 'join-ended', result });
    if (result.step === 'join' && result.outcome === 'joined') joined.current?.();
  }, []);
  const { pending, code } = state;
  // The join is sent only from a read invite, whose inviter and company the step after it names.
  // Read at the send, so a render never sends the join again.
  const invitedBy = useRef({
    inviterName: state.invite?.inviterName ?? '',
    companyName: state.invite?.companyName ?? '',
  });
  useInsertionEffect(() => {
    invitedBy.current = {
      inviterName: state.invite?.inviterName ?? '',
      companyName: state.invite?.companyName ?? '',
    };
  });
  const codeCall = code.pending;
  const { cooldownLeft } = code;

  useEffect(() => {
    if (pending === null) return;
    const aborts = new AbortController();
    switch (pending.kind) {
      case 'read':
        void landingRead(invitation, token, aborts.signal).then((read) => {
          if (!aborts.signal.aborted) dispatch({ type: 'read-ended', read });
        });
        return () => aborts.abort();
      case 'retry-join':
        void session.retryJoin(token).then((outcome) => answerJoin({ step: 'join', outcome }));
        return;
      case 'ask':
        void invitation.requestReinvite(token).then(
          () => dispatch({ type: 'ask-ended', outcome: 'asked' }),
          (error: unknown) => dispatch({ type: 'ask-ended', outcome: askOutcomeOf(error) }),
        );
        return;
      case 'decline':
        void invitation.decline(token).then(
          () => dispatch({ type: 'decline-ended', outcome: 'declined' }),
          (error: unknown) => dispatch({ type: 'decline-ended', outcome: declineOutcomeOf(error) }),
        );
        return;
    }
  }, [pending, invitation, session, token, answerJoin]);

  useEffect(() => {
    if (codeCall === null) return;
    switch (codeCall.kind) {
      case 'request':
        void session
          .requestOtp(codeCall.phone, codeCall.channel)
          .then((outcome) => dispatch({ type: 'request-ended', outcome, now: Date.now() }));
        return;
      case 'verify':
        void session.joinWithInvite(token, codeCall.code, invitedBy.current).then(answerJoin);
        return;
      // The landing offers no Google sign-in: the invite is keyed to the number.
      default:
        return;
    }
  }, [codeCall, session, token, answerJoin]);

  useEffect(() => {
    if (cooldownLeft === 0) return;
    const tick = setTimeout(() => dispatch({ type: 'tick', now: Date.now() }), COUNTDOWN_TICK_MS);
    return () => clearTimeout(tick);
  }, [cooldownLeft]);

  return useMemo(
    () => ({
      state,
      frame: inviteLandingFrame(state),
      typeCode: (next: string) => dispatch({ type: 'code-typed', code: next }),
      press: (control: InviteLandingPress) => {
        if (isLandingPress(control)) dispatch({ type: control });
      },
    }),
    [state],
  );
}

function isLandingPress(control: InviteLandingPress): control is LandingPress {
  return LANDING_PRESSES.has(control);
}
