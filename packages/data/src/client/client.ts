import { apiContract, studioAppContract } from '@raylinea/contracts';
import {
  type ApiFetcher,
  type InitClientArgs,
  type InitClientReturn,
  initClient,
} from '@ts-rest/core';

/**
 * THE typed client, one for each of the two contracts. `initClient` is called in this file alone — the
 * dependency-cruiser rule `apps-never-touch-the-wire` fails the build if an app reaches for
 * @ts-rest directly. This is @ts-rest/core, NOT @ts-rest/react-query: a framework-free core
 * client is what lets the React Query layer be replaced without touching a repository.
 *
 * `credentials` is deliberately NOT set here — the two platforms need OPPOSITE values and
 * the transport is the layer that knows which one it is. See createTransport.
 */
/**
 * What the one client is built with. Named, with its two literal flags, so the client's type can be
 * WRITTEN below: inferred, the type of a client over the whole contract is too large for the
 * compiler to print into a declaration file. The literals are what narrow every answer to the
 * statuses its route declares — widen one to `boolean` and every repository loses that.
 */
interface ClientArgs extends InitClientArgs {
  baseUrl: string;
  baseHeaders: Record<string, never>;
  api: ApiFetcher;
  throwOnUnknownStatus: true;
  validateResponse: true;
}

export type ApiClient = InitClientReturn<typeof apiContract, ClientArgs>;

/** What only the separate studio's own server has: its cards, its deals, what a product reads back, and its people as it says them. */
const studioOwn = {
  cards: studioAppContract.cards,
  deals: studioAppContract.deals,
  reads: studioAppContract.reads,
  session: studioAppContract.session,
  user: studioAppContract.user,
};
export type StudioClient = InitClientReturn<typeof studioOwn, ClientArgs>;

const argsOf = (baseUrl: string, api: ApiFetcher): ClientArgs => ({
  baseUrl,
  baseHeaders: {},
  api,
  throwOnUnknownStatus: true,
  validateResponse: true,
});

export const createApiClient = (baseUrl: string, api: ApiFetcher): ApiClient =>
  initClient(apiContract, argsOf(baseUrl, api));

export const createStudioClient = (baseUrl: string, api: ApiFetcher): StudioClient =>
  initClient(studioOwn, argsOf(baseUrl, api));
