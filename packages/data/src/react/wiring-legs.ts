import type { PanelLeg } from '@raylinea/domain';
import {
  type EarthFrame,
  pointOf,
  type SteelAnswer,
  spotCodeOf,
  type V3,
} from '@raylinea/domain/studio-kernel';
import { legsOf } from './steel-legs-of';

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
  { spots }: SteelAnswer['made'],
  { spots: [from, to], rows }: SteelAnswer['made']['rows'][number],
): readonly EarthFrame[] {
  const points: V3[] = [];
  for (let i = from; i < to; i++) if (spots.kind[i] === EARTH) points.push(pointOf(spots.at, i));
  const at = ([east, north, up]: V3) => ({ east, north, up });
  return points.flatMap((first, i): EarthFrame[] => {
    const last = points[i + 1];
    return i % 2 === 1 || last === undefined ? [] : [{ rows, ends: [at(first), at(last)] }];
  });
}

export function wiringLegsOf(made: SteelAnswer['made'] | null): WiringLegs {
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
