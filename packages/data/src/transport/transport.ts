import {
  ACCESS_REMOVED,
  AUTH_PATH_PREFIX,
  CLIENT_VERSION_HEADER,
  REQUEST_ID_HEADER,
} from '@raylinea/contracts';
import type { SessionLoss, UiLanguage } from '@raylinea/domain';
import { type ApiFetcher, type ApiFetcherArgs, tsRestFetchApi } from '@ts-rest/core';
import { ZodError } from 'zod';
import { InvalidResponseError, NetworkError, RequestCancelledError } from '../errors/errors';
import { type BorrowedToken, renewedBorrowed } from './borrowed';
import { openRequestDeadline } from './deadline';
import {
  type BlockedSignals,
  reportEntitlementBlocked,
  reportUpgradeRequired,
  type UpgradeSignals,
} from './refusals';
import type { TokenStorage } from './storage';

export type { BorrowedToken, Lent } from './borrowed';
export type { BlockedSignals, UpgradeSignals } from './refusals';

type HeadersWithSetCookie = Headers & { getSetCookie?: () => string[] };

/** What a Next server component can hand us — its own `headers()` or a plain record. */
export type RequestHeaders =
  | Headers
  | Readonly<Record<string, string | readonly string[] | undefined>>;

/**
 * What the transport tells the layer above about a refresh: refused, or renewed. It REPORTS; it
 * never reaches for the session store, which sits above it and would be a cycle. `createDataLayer`
 * is the one place the two are joined.
 *
 * REQUIRED on every mode that can hold a session, deliberately. Optional, it could be unwired
 * and everything would still compile — the store would go back to saying `authenticated` while
 * every call 401'd, and nothing would say so until someone noticed a screen rendering for a
 * person who had been signed out. A server render has no session to lose and declares no field.
 */
export interface SessionSignals {
  /** The refresh was REFUSED (401): whoever held this session no longer has one, and why. */
  onSessionLost(loss: SessionLoss): void;
  /** The refresh RENEWED the token, which may carry new roles: the person is read again. */
  onSessionRenewed(): void;
  /** False once the session is known to be gone, so a doomed refresh is not attempted again. */
  couldHoldSession(): boolean;
}

/**
 * The language the mount shows right now. The api words a code message in it and stores a new
 * account in it, so the door a person read is the language their account starts in.
 */
export type ReaderLanguage = () => UiLanguage;

type TransportConfig =
  | {
      mode: 'browser';
      baseUrl: string;
      session: SessionSignals;
      language: ReaderLanguage;
      blocked: BlockedSignals;
    }
  | {
      mode: 'mobile';
      storage: TokenStorage;
      language: ReaderLanguage;
      /** The store version this build shipped as; the api refuses one below its minimum. */
      appVersion: string;
      baseUrl: string;
      session: SessionSignals;
      upgrade: UpgradeSignals;
      blocked: BlockedSignals;
    }
  | {
      mode: 'borrowed';
      token: BorrowedToken;
      language: ReaderLanguage;
      baseUrl: string;
      session: SessionSignals;
      blocked: BlockedSignals;
    }
  | { mode: 'server'; headers: RequestHeaders };

/* HTTP's own header. A browser fills it from its settings, which a language chosen on the door
   never reaches; a phone sends none. Both modes set it from the mount. */
const ACCEPT_LANGUAGE_HEADER = 'accept-language';
const UNAUTHENTICATED = 401;
/* The server's word for "you carried no credential at all" — nothing to refresh WITH, so the
   transport spends nothing. Read from the body, because both refusals are 401 by design. */
const NO_CREDENTIAL = 'NO_CREDENTIAL';
const OK = 200;
/* From the contract, not retyped: the transport skips its one refresh-and-retry for the
   refresh call itself, and it recognises that call by this path. */
const AUTH_PREFIX = `${AUTH_PATH_PREFIX}/`;

/**
 * The ONLY headers a server render forwards. An allowlist, never a spread of the incoming
 * request: `host`, `content-length` and `accept-encoding` describe the BROWSER's request and
 * corrupt ours, and anything else is one header away from leaking a caller's identity into a
 * request it never made. No tenant header — tenancy is resolved from the session, never sent.
 */
const FORWARDED_SERVER_HEADERS = ['authorization', 'cookie', REQUEST_ID_HEADER] as const;

/**
 * A joined `set-cookie` value split back into its cookies. React Native's fetch has no
 * `getSetCookie()` and joins repeated headers with `, ` — so a response that rotates both the
 * session and the token arrives as ONE string, and reading only its first pair is how the phone
 * lost its token on every sign-in and forgot the session on the next restart. A cookie value
 * never contains a comma; the comma inside `Expires=Wed, 11 Sep …` is followed by a digit, not
 * by a `name=`, so the split lands only between cookies.
 */
const BETWEEN_COOKIES = /,\s*(?=[^;,\s=]+=)/;

function cookiesOf(headers: Headers): string[] {
  const getSetCookie = (headers as HeadersWithSetCookie).getSetCookie;
  if (typeof getSetCookie === 'function') return getSetCookie.call(headers);
  const joined = headers.get('set-cookie');
  return joined === null ? [] : joined.split(BETWEEN_COOKIES);
}

/** Merge Set-Cookie rotations into the stored jar, keyed by cookie name. */
async function absorbRotation(headers: Headers, storage: TokenStorage): Promise<void> {
  const setCookies = cookiesOf(headers);
  if (setCookies.length === 0) return;

  const jar = new Map<string, string>();
  for (const pair of ((await storage.get()) ?? '').split('; ')) {
    const eq = pair.indexOf('=');
    if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1));
  }
  for (const setCookie of setCookies) {
    const pair = setCookie.split(';')[0] ?? '';
    const eq = pair.indexOf('=');
    if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
  // Self-heal: cookie names and values never contain commas or spaces — drop anything a
  // pre-fix lossy join left behind in storage.
  for (const [name, value] of jar) {
    if (/[,\s]/.test(value) || /[,\s]/.test(name)) jar.delete(name);
  }
  if (jar.size === 0) return;
  await storage.set([...jar].map(([name, value]) => `${name}=${value}`).join('; '));
}

function forwardedHeaders(input: RequestHeaders): Record<string, string> {
  const result: Record<string, string> = {};
  for (const name of FORWARDED_SERVER_HEADERS) {
    const value =
      input instanceof Headers
        ? input.get(name)
        : Object.entries(input).find(([key]) => key.toLowerCase() === name)?.[1];
    if (typeof value === 'string' && value.length > 0) result[name] = value;
  }
  return result;
}

/**
 * Applies the mobile cookie jar and the build's version around one fetch; browser and server modes
 * skip both. Set HERE, not on the caller's headers, so the refresh carries the version too.
 */
async function sendRequest(
  config: TransportConfig,
  args: ApiFetcherArgs,
  signal: AbortSignal,
): Promise<Awaited<ReturnType<ApiFetcher>>> {
  const headers = { ...args.headers };
  if (config.mode === 'server') Object.assign(headers, forwardedHeaders(config.headers));
  else headers[ACCEPT_LANGUAGE_HEADER] = config.language();
  if (config.mode === 'borrowed') {
    const lent = await config.token.current();
    if (lent.kind === 'not-now') throw new NetworkError();
    if (lent.kind === 'token') headers.authorization = `Bearer ${lent.token}`;
  }
  if (config.mode === 'mobile') {
    const cookie = await config.storage.get();
    if (cookie) headers.cookie = cookie;
    headers[CLIENT_VERSION_HEADER] = config.appVersion;
  }
  const result = await tsRestFetchApi({
    ...args,
    headers,
    fetchOptions: {
      ...args.fetchOptions,
      credentials: config.mode === 'browser' ? 'include' : 'omit',
      signal,
    },
  });
  if (config.mode === 'mobile') {
    /* The server has answered, and may have committed: a jar that cannot be written is not "no
       connection", and saying so would name a false reason. */
    await absorbRotation(result.headers, config.storage).catch(() => {
      throw new InvalidResponseError();
    });
  }
  return result;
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
function worthRefreshing(
  config: TransportConfig,
  pathname: string,
  first: Awaited<ReturnType<ApiFetcher>>,
): boolean {
  if (codeOf(first) !== NO_CREDENTIAL) return true;
  return config.mode === 'browser' && !pathname.startsWith(AUTH_PREFIX);
}

/** Only the server knows a company removed this person; any other refusal is a plain sign-out. */
function lossOf(refused: Awaited<ReturnType<ApiFetcher>>): SessionLoss {
  return codeOf(refused) === ACCESS_REMOVED ? 'access-removed' : 'signed-out';
}

/**
 * The ten-minute API token is renewed from the session cookie: a 401 on any route
 * but the refresh itself is answered by ONE refresh and ONE retry — the boot check
 * (`GET /auth/session`) included, which is how a restarted phone whose token has lapsed comes
 * back signed in. That is why the boot check may NOT simply skip the retry. A server render
 * never refreshes: it holds no jar and must not rotate a visitor's cookies.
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
  if (config.mode === 'server' || first.status !== UNAUTHENTICATED) return first;
  if (config.mode === 'borrowed') {
    return renewedBorrowed(config, first, () => sendRequest(config, args, signal), lossOf);
  }
  const { pathname } = new URL(args.path);
  if (pathname === `${AUTH_PREFIX}refresh`) return first;
  if (!config.session.couldHoldSession()) return first;
  if (!worthRefreshing(config, pathname, first)) return first;
  if (config.mode === 'mobile' && (await config.storage.get()) === null) return first;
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
  /* Only a REFUSAL ends a session. A 5xx during a deploy, a 429, a too-old build turned away by a
     machine that took a raised minimum: each is the truth about this call, handed back as the
     refresh's own answer, and the person stays signed in. */
  if (refreshed.status !== UNAUTHENTICATED) return refreshed;
  config.session.onSessionLost(lossOf(refreshed));
  return first;
}

/**
 * EVERY request in both apps passes through here. Retry, logging, tracing and token refresh
 * land in THIS function and nowhere else — that is the whole reason this layer exists.
 *
 * `credentials` is set HERE and not on the client because the platforms need opposite
 * values, and getting that wrong is silent:
 *  - web has no storage; the browser owns the HttpOnly cookie and must send it cross-origin.
 *  - RN has storage, and the jar is then the ONLY cookie path. With native handling on, iOS
 *    CFNetwork merges its own copy into our manual header ("token,token") and the server
 *    rejects the session — a 401 with everything looking correct.
 *  - a Next server render has no cookie jar at all: it forwards the allowlist above and
 *    otherwise sends nothing, so one render can never inherit another request's identity.
 */
export function createTransport(config: TransportConfig): ApiFetcher {
  return async (args) => {
    const callerSignal = args.fetchOptions?.signal;
    // Already-cancelled work must not open a socket — and must not be reported as a network
    // failure, which is what a retry policy would act on.
    if (callerSignal?.aborted) throw new RequestCancelledError();

    const deadline = openRequestDeadline(callerSignal, args.route);
    try {
      const first = await sendRequest(config, args, deadline.signal);
      const answer = await refreshedOnce(config, args, deadline.signal, first);
      if (config.mode === 'mobile') reportUpgradeRequired(config.upgrade, answer);
      if (config.mode !== 'server') reportEntitlementBlocked(config.blocked, answer);
      return answer;
    } catch (error) {
      // ts-rest runs client response validation INSIDE the fetcher, so a contract mismatch
      // surfaces here as a raw ZodError. It is a bad response, not a bad network: pass it
      // through untouched and let normalizeClientError strip the Zod internals.
      if (error instanceof ZodError) throw error;
      // Already classified where it happened, after the answer arrived.
      if (error instanceof InvalidResponseError) throw error;
      throw deadline.classify(error);
    } finally {
      deadline.release();
    }
  };
}
