import type { Coordinate } from '@raylinea/domain';
import { find } from 'geo-tz';

/**
 * The site's own clock (S2.1): the IANA zone of the land the pin stands on — quarter-
 * and half-hour zones and summer time included — or, at sea, the zone of its hour of longitude
 * that the boundaries name. `null` only where none is named, and the reader then counts the hour
 * from the longitude (`siteTimeZoneOf`).
 */
export function siteTimeZoneAt(pin: Coordinate): string | null {
  return find(pin.latitude, pin.longitude)[0] ?? null;
}
