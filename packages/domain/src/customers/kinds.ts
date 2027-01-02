/** What the customer is, which decides the board, the tax and the help of the state. */
export const CUSTOMER_TYPES = [
  'home',
  'ownersGroup',
  'business',
  'industry',
  'institution',
] as const;
export type CustomerType = (typeof CUSTOMER_TYPES)[number];

export const ROOF_TYPES = [
  'concrete',
  'tiles',
  'metal',
  'flat',
  'ground',
  'carport',
  'other',
] as const;
export type RoofType = (typeof ROOF_TYPES)[number];

export const CUSTOMER_NAME_MAX = 120;
export const CUSTOMER_EMAIL_MAX = 254;
export const CONTACT_ROLE_MAX = 60;

/** How a pin came onto the map. `town` and `postCode` stand for the place and not for the house. */
export const PIN_KINDS = ['exact', 'postCode', 'town'] as const;
export type PinKind = (typeof PIN_KINDS)[number];

export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

const LATITUDE_MAX = 90;
const LONGITUDE_MAX = 180;
const PLACES = 1_000_000;
const PAIR = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/u;

/** A point as people copy it from a map: `18.5204, 73.8567`. `null` for anything else. */
export function readPoint(typed: string): GeoPoint | null {
  const found = PAIR.exec(typed);
  if (found === null) return null;
  const latitude = Math.round(Number(found[1]) * PLACES) / PLACES;
  const longitude = Math.round(Number(found[2]) * PLACES) / PLACES;
  const isOnEarth = Math.abs(latitude) <= LATITUDE_MAX && Math.abs(longitude) <= LONGITUDE_MAX;
  return isOnEarth ? { latitude, longitude } : null;
}
