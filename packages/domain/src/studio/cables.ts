import type { ModelPoint } from './roof-scene';
import type { WirePlace } from './wiring';
import type { BoxId, StringId } from './wiring-ids';

/**
 * The cables of a wiring as the studio draws and counts them (`T-M05-006`). They are worked out each time
 * (`cable-router.ts`, in the kernel) and never kept.
 */

/** A piece of a cable's way: straight, on one surface, whose outside `flat` names. */
export interface CablePiece {
  readonly to: ModelPoint;
  readonly flat: ModelPoint;
}

/** A way as the 3D draws it and as it is measured: from its first point, piece by piece. */
export interface CableWay {
  readonly from: ModelPoint;
  readonly pieces: readonly CablePiece[];
}

export function wayLengthM({ from, pieces }: CableWay): number {
  let sum = 0;
  let at = from;
  for (const { to } of pieces) {
    sum += Math.hypot(to.east - at.east, to.north - at.north, to.up - at.up);
    at = to;
  }
  return sum;
}

/** A string's cable. */
export interface StringCable {
  readonly string: StringId;
  readonly box: BoxId;
  /** From its first panel and from its last one to the inverter. */
  readonly ends: readonly CableWay[];
  /** Between two of its panels that stand on different rows. */
  readonly jumps: readonly CableWay[];
  /** The metres of its plus and minus cable together, with no spare. */
  readonly metres: number;
  /** The metres of one way, the longer one: what the surge rule asks. */
  readonly longestM: number;
}

/**
 * What the power company asks for between the breaker box and where solar joins, in the order the power
 * goes; and the controller that holds solar power back, which stands beside them and carries none of it.
 */
export const COMPANY_CASES = ['solar_meter', 'lock_switch', 'controller'] as const;
export type CompanyCase = (typeof COMPANY_CASES)[number];

/** Where each AC board, the main board, the power company's own cases and the meter stand. */
export interface GridStands {
  readonly boards: readonly WirePlace[];
  readonly main: WirePlace | null;
  readonly company: readonly { readonly kind: CompanyCase; readonly place: WirePlace }[];
  readonly meter: WirePlace | null;
}

/** A cable on the grid's side. */
export interface GridCable {
  /** The boxes whose power it carries. */
  readonly boxes: readonly BoxId[];
  /** Into the AC board, from there to the main board, or on to the meter. */
  readonly goes: 'to_board' | 'to_main' | 'to_meter';
  readonly way: CableWay;
  readonly metres: number;
}

export interface WiringCables {
  readonly stands: GridStands;
  readonly strings: readonly StringCable[];
  readonly grid: readonly GridCable[];
  /** Strings with no way to their inverter: its place is gone, or nothing leads there. */
  readonly lost: readonly StringId[];
  /** A cable of the grid's side whose two ends stand finds no way. */
  readonly gridLost: boolean;
}
