import type { PanelLeg } from '@raylinea/domain';
import type { SteelAnswer } from '@raylinea/domain/studio-kernel';
import { legsOf } from './steel-legs-of';

export type WiringLegs = Readonly<Record<string, readonly PanelLeg[]>>;
export const NO_LEGS: WiringLegs = {};

/** The legs the Structure step made, by the panel row they stand under: a string's cable goes down one. */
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
  return legs;
}
