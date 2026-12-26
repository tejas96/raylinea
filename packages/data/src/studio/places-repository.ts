import type { GeoPoint, PlaceAnswer, PlaceSuggestions } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt } from '../errors/errors';

/**
 * The place search of Site details. Every answer says whether the map service answered: a search
 * that is down is a state the form draws, never a failed read.
 */
export interface PlacesRepository {
  /** `session` is one search, from its first letter to the picked suggestion. */
  suggest(query: string, session: string, signal?: AbortSignal): Promise<PlaceSuggestions>;
  details(placeId: string, session: string, signal?: AbortSignal): Promise<PlaceAnswer>;
  at(point: GeoPoint, signal?: AbortSignal): Promise<PlaceAnswer>;
}

export function createPlacesRepository(api: ApiClient): PlacesRepository {
  const routes = api.places;
  return {
    suggest: (query, session, signal) =>
      bodyAt(() => routes.suggest({ query: { query, session }, fetchOptions: { signal } }), 200),
    details: (placeId, session, signal) =>
      bodyAt(() => routes.details({ query: { placeId, session }, fetchOptions: { signal } }), 200),
    at: (point, signal) => bodyAt(() => routes.at({ query: point, fetchOptions: { signal } }), 200),
  };
}
