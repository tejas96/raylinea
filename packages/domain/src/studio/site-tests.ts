import type { RoofName } from './roof-names';

/**
 * What a crew tests on a plant that is built, and what the design says that each test gives. The list is made from
 * the design (`site-tests-of.ts`, in the kernel).
 */

/** In the order that they are done in: with no power first. */
export const SITE_TESTS = [
  /** Each earth pit alone, in ohm. */
  'earth_ohm',
  /** Every frame of a roof is joined to earth: a tick. */
  'earth_joined',
  /** The upward pull that an anchor in a slab holds, in kN: one of each roof. */
  'anchor_pull',
  /** Plus is on plus at a string's end: a tick. */
  'polarity',
  /** Each string open, in volts. */
  'open_volts',
  /** Between a string and earth, in megaohm. */
  'insulation',
  /** Each string short-circuited in the sun, in amps. */
  'short_amps',
  /** From the grid's switch opened to an inverter that gives nothing, in seconds. */
  'grid_loss',
] as const;
export type SiteTestKind = (typeof SITE_TESTS)[number];

const TICKS = ['earth_joined', 'polarity'] as const satisfies readonly SiteTestKind[];
/** A test that a crew only ticks: a meter shows no value of it. */
export const isSiteTick = (kind: SiteTestKind): kind is (typeof TICKS)[number] =>
  TICKS.some((tick) => tick === kind);

/** What of a plant a test is of, by the number or the name that the drawings give it. */
export type SiteTestOf =
  | { readonly of: 'pit' | 'string' | 'line'; readonly nth: number }
  /** `nth`: `null` for the only one. */
  | { readonly of: 'inverter'; readonly nth: number | null }
  /** `nth`: which one of those with the same name; `null`: no other has it. */
  | { readonly of: 'roof'; readonly name: RoofName; readonly nth: number | null }
  | { readonly of: 'ground' };

/** One test of a plant. */
export interface SiteTest {
  readonly kind: SiteTestKind;
  readonly on: SiteTestOf;
  /** What the design lets it be; `null`: the design says no such end. */
  readonly least: number | null;
  readonly most: number | null;
}
