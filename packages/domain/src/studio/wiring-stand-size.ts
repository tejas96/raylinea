import type { InverterFacts, InverterModel, WirePlace } from './wiring';
import { MOST_REACH_M } from './wiring-lanes';

/** What the things of a wiring measure. */

/** What a box measures, with the free space it needs round it. */
export interface StandSize {
  readonly wideM: number;
  readonly highM: number;
  readonly deepM: number;
  readonly sideM: number;
  readonly aboveM: number;
  readonly belowM: number;
  /** It stands on the floor, before a wall too: a battery, or a box too heavy to hang. */
  readonly onFloor?: true;
}

/** A thing of the wiring that stands somewhere already. */
export interface PlacedThing {
  readonly place: WirePlace;
  readonly size: StandSize;
}

const MM = 1000;
/** A box whose datasheet gives no size, by its kW: small ones on a wall, one as big as a cupboard. */
const SIZE_ELSE = { wideM: 0.4, highM: 0.52, deepM: 0.2 };
const BIG_ELSE = { wideM: 1.05, highM: 0.66, deepM: 0.36 };
const BIG_FROM_KW = 50;
/** The free space where the manual is silent. */
const SIDE_M = 0.3;
const ABOVE_M = 0.5;
const BELOW_M = 0.5;

/** The most that a wall of a house is asked to hold. */
const WALL_MOST_KG = 150;

/** What an inverter takes on a wall, from its datasheet; ours where it is silent. */
export function standSizeOf(spec: InverterFacts): StandSize {
  const metres = (mm: number | null | undefined, or: number) => (mm == null ? or : mm / MM);
  if (spec.kind !== 'inverter')
    return { ...SIZE_ELSE, sideM: SIDE_M, aboveM: ABOVE_M, belowM: BELOW_M };
  const other = (spec.acKw ?? 0) >= BIG_FROM_KW ? BIG_ELSE : SIZE_ELSE;
  const heavy = spec.sort === 'central' || (spec.weightKg ?? 0) > WALL_MOST_KG;
  return {
    ...(heavy ? { onFloor: true } : {}),
    wideM: metres(spec.widthMm, other.wideM),
    highM: metres(spec.heightMm, other.highM),
    deepM: metres(spec.depthMm, other.deepM),
    sideM: metres(spec.clearance?.sideMm, SIDE_M),
    aboveM: metres(spec.clearance?.aboveMm, ABOVE_M),
    belowM: metres(spec.clearance?.belowMm, BELOW_M),
  };
}

const HAIR = 1e-6;

/** Whether a box needs more room somewhere than another one of `had`. */
export const growsPast = (size: StandSize, had: StandSize): boolean =>
  size.wideM > had.wideM + HAIR ||
  size.highM > had.highM + HAIR ||
  size.deepM > had.deepM + HAIR ||
  size.sideM > had.sideM + HAIR ||
  size.aboveM > had.aboveM + HAIR ||
  size.belowM > had.belowM + HAIR;

/** The room beside a box where the AC board of its group stands. */
export const BOARD_ROOM_M = 0.5;

/** The case where up to 24 strings of a central inverter come together, on its own stand. */
export const COMBINER_CASE: StandSize = {
  ...{ wideM: 0.75, highM: 0.7, deepM: 0.25 },
  ...{ sideM: 0.2, aboveM: 0.1, belowM: 0.3 },
};

/** A board, a switch, a DCDB or the meter: a small case. */
export const SMALL_CASE: StandSize = {
  ...{ wideM: 0.3, highM: 0.36, deepM: 0.14 },
  ...{ sideM: 0.1, aboveM: 0.1, belowM: 0.1 },
};

/** The size of an inverter by its model; a small case where that is gone. */
export function sizeOfModel(
  models: readonly InverterModel[],
  model: InverterModel['id'],
): StandSize {
  const spec = models.find(({ id }) => id === model)?.spec;
  return spec === undefined ? SMALL_CASE : standSizeOf(spec);
}

/** The least between the side of an inverter and its DCDB, for the cables that come down there. */
export const DCDB_GAP_M = 0.3;

/** An inverter in a row, with the room it keeps on its right for its DCDB; 0 where it has none. */
export interface RowSize extends StandSize {
  readonly rightM: number;
}

/** How many strings it will have is not known yet, so the room is as wide as their cables ever need. */
export const rowSizeOf = (size: StandSize, dcdb: boolean): RowSize => ({
  ...size,
  rightM: dcdb ? MOST_REACH_M + SMALL_CASE.wideM : 0,
});
