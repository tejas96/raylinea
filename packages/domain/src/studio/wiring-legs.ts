import type { PanelLeg } from './panel-row-model';
import { legsOf } from './steel-legs';
import { pointOf, type SteelMade, type V3 } from './steel-maker';
import { spotCodeOf } from './steel-maker-kinds';
import type { EarthFrame } from './wiring-earth-frames';

/** What the wiring reads of the steel the Structure step made. */
export interface WiringLegs {
  /** The legs, by the panel row they stand under: a string's cable goes down one. */
  readonly legs: Readonly<Record<string, readonly PanelLeg[]>>;
  /** Each stretch that carries the earth from its one end to the other. */
  readonly frames: readonly EarthFrame[];
}
const NO_LEGS: WiringLegs = { legs: {}, frames: [] };

const EARTH = spotCodeOf('earth');

/** The frames of a table: its maker puts two earth points on each, the one after the other. */
function framesOf(
  { spots }: SteelMade,
  { spots: [from, to], rows }: SteelMade['rows'][number],
): readonly EarthFrame[] {
  const points: V3[] = [];
  for (let i = from; i < to; i++) if (spots.kind[i] === EARTH) points.push(pointOf(spots.at, i));
  const at = ([east, north, up]: V3) => ({ east, north, up });
  return points.flatMap((first, i): EarthFrame[] => {
    const last = points[i + 1];
    return i % 2 === 1 || last === undefined ? [] : [{ rows, ends: [at(first), at(last)] }];
  });
}

export function wiringLegsOf(made: SteelMade | null): WiringLegs {
  if (made === null) return NO_LEGS;
  const legs: Record<string, readonly PanelLeg[]> = {};
  for (const table of made.rows) {
    const mine = legsOf(made, table).map(
      ({ floor, top }): PanelLeg => ({
        ...{ east: floor[0], north: floor[1], footM: floor[2], headM: top[2] },
      }),
    );
    if (mine.length > 0) for (const row of table.rows) legs[row] = mine;
  }
  return { legs, frames: made.rows.flatMap((table) => framesOf(made, table)) };
}
