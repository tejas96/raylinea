/** What a place of an inverter is like (`T-M05-006`), as a screen reads it: the kernel works it out (`placeReadOf`). */

/** Why a thing cannot stand at a place. */
export type NoPlace = 'panel' | 'thing' | 'narrow' | 'steep' | 'neighbour';

/** What a person should know of a place that is allowed. */
export type PlaceWarn =
  /** The way out of the stair room must stay free. */
  | 'way_out'
  /** Less than a metre is left to walk before it. */
  | 'walk';

export interface PlaceRead {
  readonly refused: NoPlace | null;
  readonly warns: readonly PlaceWarn[];
}

export interface BoxPlaceRead extends PlaceRead {
  /** Its wall or its roof is not there any more. */
  readonly gone: boolean;
  /** Hours of sun a day over the year; 0 in a room. */
  readonly hours: number;
}

/** Above this many hours of sun a day an inverter stands hot, and the step says so. */
export const SUNNY_HOURS = 5;
/** Above this many its wall is coloured the darkest. */
export const FULL_SUN_HOURS = 8;
