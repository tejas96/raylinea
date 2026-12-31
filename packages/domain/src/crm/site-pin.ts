import type { Coordinate } from '../format/areas';

/** A stored pin keeps six decimals, about 0.1 m — finer than any picture a roof is pinned on. */
const PIN_STORED_DECIMALS = 6;

/** A pin as the lead's timeline records it. A coordinate is a code, never a localised number. */
export function pinRecordText({ latitude, longitude }: Coordinate): string {
  return `${latitude.toFixed(PIN_STORED_DECIMALS)}, ${longitude.toFixed(PIN_STORED_DECIMALS)}`;
}
