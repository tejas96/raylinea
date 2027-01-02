import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

export interface Spot {
  readonly latitude: number;
  readonly longitude: number;
}

/** What the map knows: addresses for some letters, and the address of a spot. */
export function createPlaceRepository({ place }: ApiClient) {
  return {
    search: (search: string, near: Spot | null, signal?: AbortSignal) =>
      answerOf(place.search({ query: { search, ...near }, fetchOptions: { signal } }), 200),
    at: (query: Spot, signal?: AbortSignal) =>
      answerOf(place.at({ query, fetchOptions: { signal } }), 200),
  };
}
export type PlaceRepository = ReturnType<typeof createPlaceRepository>;
