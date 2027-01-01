import { ACCESS_REMOVED, AUTH_PATH_PREFIX } from '@raylinea/contracts';
import type { SessionLoss, UiLanguage } from '@raylinea/domain';
import { type ApiFetcher, type ApiFetcherArgs, tsRestFetchApi } from '@ts-rest/core';
import { ZodError } from 'zod';
import { RequestCancelledError } from '../errors/errors';
import { openRequestDeadline } from './deadline';

/**
 * What the transport tells the layer above about a refresh: refused, or renewed. It REPORTS; it
 * never reaches for the session store, which sits above it and would be a cycle. `createDataLayer`
 * is the one place the two are joined.
 *
 * REQUIRED, deliberately. Optional, it could be unwired
 * and everything would still compile — the store would go back to saying `authenticated` while
 * every call 401'd, and nothing would say so until someone noticed a screen rendering for a
 * person who had been signed out.
 */
export interface SessionSignals {
  /** The refresh was REFUSED (401): whoever held this session no longer has one, and why. */
  onSessionLost(loss: SessionLoss): void;
  /** The refresh RENEWED the token, which may carry a company joined elsewhere: the person is read again. */
  onSessionRenewed(): void;
  /** False once the session is known to be gone, so a doomed refresh is not attempted again. */
  couldHoldSession(): boolean;
}

/**
 * The language the mount shows right now. The api words a code message in it and stores a new
 * account in it, so the door a person read is the language their account starts in.
 */
export type ReaderLanguage = () => UiLanguage;

export interface TransportConfig {
  baseUrl: string;
  session: SessionSignals;
  language: ReaderLanguage;
}

/* HTTP's own header. A browser fills it from its settings, which a language chosen on the door
   never reaches, so it is set from the mount. */
const ACCEPT_LANGUAGE_HEADER = 'accept-language';
const UNAUTHENTICATED = 401;
/* The server's word for "you carried no credential at all" — nothing to refresh WITH, so the
   transport spends nothing. Read from the body, because both refusals are 401 by design. */
const NO_CREDENTIAL = 'NO_CREDENTIAL';
const OK = 200;
/* From the contract, not retyped: the transport skips its one refresh-and-retry for the
   refresh call itself, and it recognises that call by this path. */
const AUTH_PREFIX = `${AUTH_PATH_PREFIX}/`;

/** One fetch. The browser owns the HttpOnly session cookie, and sends it to the api's own origin. */
function sendRequest(
  config: TransportConfig,
  args: ApiFetcherArgs,
  signal: AbortSignal,
): Promise<Awaited<ReturnType<ApiFetcher>>> {
  return tsRestFetchApi({
    ...args,
    headers: { ...args.headers, [ACCEPT_LANGUAGE_HEADER]: config.language() },
    fetchOptions: { ...args.fetchOptions, credentials: 'include', signal },
  });
}

/** The refusal's code, read defensively: a shape we do not recognise has none. */
function codeOf(response: Awaited<ReturnType<ApiFetcher>>): unknown {
  return (response.body as { error?: { code?: unknown } } | undefined)?.error?.code;
}

/**
 * Is this 401 worth a refresh? A call that carried NOTHING usually is not — a refresh renews a
 * credential, and with none it can only 401 again, which is what every signed-out page load used
 * to pay. The exception is the browser mid-session: it keeps the session cookie for `/auth` alone
 * and the token cookie dies with the token, so after ten minutes every call OUTSIDE `/auth`
 * carries nothing while the refresh would still carry the session. Under `/auth` (the boot check)
 * the session cookie is sent when there is one, so there nothing means nothing.
 */
function worthRefreshing(pathname: string, first: Awaited<ReturnType<ApiFetcher>>): boolean {
  return codeOf(first) !== NO_CREDENTIAL || !pathname.startsWith(AUTH_PREFIX);
}

/** Only the server knows a company removed this person; any other refusal is a plain sign-out. */
function lossOf(refused: Awaited<ReturnType<ApiFetcher>>): SessionLoss {
  return codeOf(refused) === ACCESS_REMOVED ? 'access-removed' : 'signed-out';
}

/**
 * The ten-minute API token is renewed from the session cookie: a 401 on any route
 * but the refresh itself is answered by ONE refresh and ONE retry — the boot check
 * (`GET /auth/session`) included, which is how a page opened after its token lapsed comes back
 * signed in. That is why the boot check may NOT simply skip the retry.
 *
 * A refresh the server REFUSES still hands the original 401 to the caller — and reports the loss
 * with the reason the server named, or the store would stay `authenticated` while every call
 * 401'd. Once the session cannot be held (`canRenew`), a further 401 gets no refresh at all: a
 * wrong OTP code answers 401, so five tries used to post five doomed refreshes behind them.
 */
async function refreshedOnce(
  config: TransportConfig,
  args: ApiFetcherArgs,
  signal: AbortSignal,
  first: Awaited<ReturnType<ApiFetcher>>,
): Promise<Awaited<ReturnType<ApiFetcher>>> {
  if (first.status !== UNAUTHENTICATED) return first;
  const { pathname } = new URL(args.path);
  if (pathname === `${AUTH_PREFIX}refresh`) return first;
  if (!config.session.couldHoldSession()) return first;
  if (!worthRefreshing(pathname, first)) return first;
  const refreshed = await sendRequest(
    config,
    {
      ...args,
      path: `${config.baseUrl}${AUTH_PREFIX}refresh`,
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ foreground: true }),
      rawBody: { foreground: true },
      contentType: 'application/json',
      validateResponse: false,
    },
    signal,
  );
  if (refreshed.status === OK) {
    config.session.onSessionRenewed();
    return sendRequest(config, args, signal);
  }
  /* Only a REFUSAL ends a session. A 5xx during a deploy or a 429 is the truth about this call,
     handed back as the refresh's own answer, and the person stays signed in. */
  if (refreshed.status !== UNAUTHENTICATED) return refreshed;
  config.session.onSessionLost(lossOf(refreshed));
  return first;
}

/**
 * EVERY request passes through here. Retry, logging, tracing and token refresh
 * land in THIS function and nowhere else — that is the whole reason this layer exists.
 */
export function createTransport(config: TransportConfig): ApiFetcher {
  return async (args) => {
    const callerSignal = args.fetchOptions?.signal;
    // Already-cancelled work must not open a socket — and must not be reported as a network
    // failure, which is what a retry policy would act on.
    if (callerSignal?.aborted) throw new RequestCancelledError();

    const deadline = openRequestDeadline(callerSignal);
    try {
      const first = await sendRequest(config, args, deadline.signal);
      return await refreshedOnce(config, args, deadline.signal, first);
    } catch (error) {
      // ts-rest runs client response validation INSIDE the fetcher, so a contract mismatch
      // surfaces here as a raw ZodError. It is a bad response, not a bad network: pass it
      // through untouched and let normalizeClientError strip the Zod internals.
      if (error instanceof ZodError) throw error;
      throw deadline.classify(error);
    } finally {
      deadline.release();
    }
  };
}
