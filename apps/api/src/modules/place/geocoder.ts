import type { MapPlace } from '@raylinea/domain';

export interface Point {
  readonly latitude: number;
  readonly longitude: number;
}

export interface GeocodedPlace extends Point {
  readonly place: MapPlace;
  readonly isHouse: boolean;
}

/** Where an answer is looked for, and in which language it comes. */
export interface PlaceQuestion {
  readonly countryCode: string | null;
  readonly language: string;
}

/** The way out to a service that knows addresses. It never throws: `null` says that it does not answer. */
export interface Geocoder {
  readonly isSet: boolean;
  /** Whose data it is, as its licence asks. */
  readonly credit: string | null;
  search(
    text: string,
    near: Point | null,
    question: PlaceQuestion,
  ): Promise<readonly GeocodedPlace[] | null>;
  at(point: Point, question: PlaceQuestion): Promise<readonly GeocodedPlace[] | null>;
}

/** A `symbol` on purpose: a string DI token collides silently across modules. */
export const GEOCODER = Symbol('GEOCODER');
