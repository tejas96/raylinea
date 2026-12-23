import type { RoofName } from '@raylinea/domain';

/** Every row of the design in one list, by roof, each with its sun. */

export interface RowListed {
  readonly id: string;
  readonly count: number;
  /** Its table: so many along it, and so many up it; a tent's two sides are two. */
  readonly across: number;
  readonly up: number;
  /** The sun its panels keep, in whole percent; `null` until it is worked out. */
  readonly sunPercent: number | null;
  /** The same for some of its panels in their order, from 0 to 1 on the sun's colours. */
  readonly chips: readonly number[];
  readonly locked: boolean;
}

export interface RowsListed {
  readonly roofs: readonly {
    readonly roof: string;
    readonly name: RoofName;
    readonly rows: readonly RowListed[];
  }[];
}
