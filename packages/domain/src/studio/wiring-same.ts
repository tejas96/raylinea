import type { StudioWiring } from './wiring';
import { wiringToCentimetre } from './wiring-places';

/** Numbers this near are one number: a millimetre on the ground, a watt of a kilowatt. */
const STEPS = 1_000;

/** A value as its JSON reads it, whoever built it: each object's keys in one order, each number to its step. */
function plain(_key: string, value: unknown): unknown {
  if (typeof value === 'number') return Math.round(value * STEPS) / STEPS;
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * The wiring as the save keeps it, for the one that stands may come from there and the other was only just
 * worked out; without the names of its strings and what hangs on them, for a share gives each a new one.
 */
function seenOf(wiring: StudioWiring) {
  const { strings, lastString: _s, lastBox: _b, bends: _c, ...rest } = wiringToCentimetre(wiring);
  return { ...rest, strings: strings.map(({ id: _id, ...string }) => string) };
}

/**
 * Whether a wiring laid anew is, to a person's eye, the one that stands: the same inverters at the same
 * places, and the same panels in the same order on each of their inputs. The one that stands then stays,
 * with the cables a hand bent.
 */
export const sameWiring = (stands: StudioWiring, laid: StudioWiring): boolean =>
  JSON.stringify(seenOf(stands), plain) === JSON.stringify(seenOf(laid), plain);
