/**
 * What a person said of a design's losses in a year, as the design holds it. Only the losses that no part of
 * the design tells are here; one not set reads the market's start value, or the panel's own datasheet.
 */

export const ENERGY_SET = ['dust', 'mismatch', 'first_year', 'downtime'] as const;
export type EnergySet = (typeof ENERGY_SET)[number];

/** Each in percent of what is left before it. */
export interface EnergyHand {
  readonly losses?: Readonly<Partial<Record<EnergySet, number>>>;
}
