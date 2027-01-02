import { MEMBER_HEADER, RIGHTS_MARK_HEADER, SEAT_MOVED } from '@raylinea/contracts';
import type { UiLanguage } from '@raylinea/domain';
import { type ApiFetcher, tsRestFetchApi } from '@ts-rest/core';
import { ZodError } from 'zod';
import { RequestCancelledError, toApiError } from '../errors/errors';
import { openRequestDeadline } from './deadline';
import type { ShownSeat } from './window-seat';

/** The language the mount shows right now, sent with each call. */
export type ReaderLanguage = () => UiLanguage;

export interface TransportConfig {
  baseUrl: string;
  language: ReaderLanguage;
  seat: ShownSeat;
}

/* HTTP's own header. A browser fills it from its settings, which a language chosen in the app never
   reaches, so it is set from the mount. */
const ACCEPT_LANGUAGE_HEADER = 'accept-language';

const isSeatMoved = (answer: { status: number; body: unknown }) =>
  answer.status === 409 && toApiError(answer).code === SEAT_MOVED;

/**
 * EVERY request passes through here. Retry, logging, tracing and the signed-in person's credential
 * land in THIS function and nowhere else — that is the whole reason this layer exists.
 */
export function createTransport(config: TransportConfig): ApiFetcher {
  return async (args) => {
    const callerSignal = args.fetchOptions?.signal;
    // Already-cancelled work must not open a socket — and must not be reported as a network
    // failure, which is what a retry policy would act on.
    if (callerSignal?.aborted) throw new RequestCancelledError();

    const deadline = openRequestDeadline(callerSignal);
    const memberId = config.seat.memberId();
    try {
      const answer = await tsRestFetchApi({
        ...args,
        headers: {
          ...args.headers,
          [ACCEPT_LANGUAGE_HEADER]: config.language(),
          ...(memberId === null ? {} : { [MEMBER_HEADER]: memberId }),
        },
        fetchOptions: { ...args.fetchOptions, credentials: 'include', signal: deadline.signal },
      });
      if (isSeatMoved(answer)) config.seat.onMoved(args.method !== 'GET');
      const rights = answer.headers.get(RIGHTS_MARK_HEADER);
      if (rights !== null) config.seat.onRights(rights);
      return answer;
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
