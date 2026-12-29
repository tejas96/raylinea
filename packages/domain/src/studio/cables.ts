import type { ModelPoint } from './roof-scene';
import type { WiredBoard, WirePlace } from './wiring';
import type { BoxId, CableName, SourceId, StringId } from './wiring-ids';
import type { Earthed, EarthPitStands } from './wiring-shapes';
import type { AcBoard } from './wiring-sources';

/**
 * The cables of a wiring as the studio draws and counts them. They are worked out each time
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
  /** `null` for a line of small inverters: it ends at its AC board. */
  readonly box: BoxId | null;
  /** From its first panel and from its last one to the inverter; a line has the one way to its board. */
  readonly ends: readonly CableWay[];
  /** Between two of its panels that stand on different rows. */
  readonly jumps: readonly CableWay[];
  /** Those of them that find no way: in none of its metres. */
  readonly jumpsLost: number;
  /** The metres of its plus and minus cable together, with no spare. */
  readonly metres: number;
  /** The metres of one way, the longer one: what the surge rule asks. */
  readonly longestM: number;
}

/**
 * A stretch the cables of strings lie along together once they left the frames: over the roof and down the
 * wall. A string stands once for each of its cables there.
 */
export interface CableStretch {
  readonly cables: readonly StringId[];
  readonly metres: number;
}

/**
 * What stands between the ACDB and where solar joins, in the order the power goes: what the power
 * company asks for, and the switch that cuts the house off the street in a power cut (`backup`). The
 * zero-export device that holds solar power back stands beside them and carries none of it.
 */
export const COMPANY_CASES = ['solar_meter', 'lock_switch', 'backup', 'controller'] as const;
export type CompanyCase = (typeof COMPANY_CASES)[number];

/** Where each ACDB, each main one, the power company's own cases and the meter stand. */
export interface GridStands {
  /** The AC boards; `null` where one has no place yet. */
  readonly boards: readonly (AcBoard & { readonly place: WirePlace | null })[];
  /** The main boards; none where one AC board takes all. */
  readonly mains: readonly {
    readonly board: Omit<WiredBoard, 'place'>;
    readonly place: WirePlace | null;
  }[];
  readonly company: readonly { readonly kind: CompanyCase; readonly place: WirePlace }[];
  readonly meter: WirePlace | null;
}

/** A cable on the grid's side. */
export interface GridCable {
  readonly cable: CableName;
  /** Everything whose power it carries. */
  readonly from: readonly SourceId[];
  /** Into the AC board, from there to the main board, or on to the meter. */
  readonly goes: 'to_board' | 'to_main' | 'to_meter';
  readonly way: CableWay;
  readonly metres: number;
}

/** A cable of the grid's side that is not made: nothing leads from one end to the other, or an end has no place. */
export interface LostCable {
  readonly cable: CableName;
  readonly why: 'no_way' | 'no_end';
}

/** The cable of a battery to its hybrid; one on the AC side goes to its AC board (`grid`). */
export interface BatteryCable {
  readonly box: BoxId;
  readonly way: CableWay;
  readonly metres: number;
}

/** A combiner of a central inverter with the strings that end at it; `null`: no place is free for it. */
export interface CombinerStand {
  readonly box: BoxId;
  /** Which one of that inverter, from 0. */
  readonly nth: number;
  readonly strings: readonly StringId[];
  readonly place: WirePlace | null;
}

/** The DCDB before an inverter: its strings go through it. `null`: no place is free, and they go straight on. */
export interface DcdbStand {
  readonly box: BoxId;
  readonly place: WirePlace | null;
}

/** The cable that takes a combiner's strings on to its inverter. */
export interface CombinerCable {
  readonly box: BoxId;
  readonly nth: number;
  readonly way: CableWay;
  readonly metres: number;
}

/** What the earth wires are for: the frames, our own cases, the LAs, and from pit to pit. */
export type EarthPart = 'frames' | 'boxes' | 'lightning' | 'joint';

/** One earth wire, from what it earths to the frame or the pit it ends at. */
export interface EarthWire {
  readonly part: EarthPart;
  /** The cable of the case it earths, whose size it follows; `null` for one with none, and for all else. */
  readonly cable: CableName | null;
  readonly way: CableWay;
  readonly metres: number;
  /** The pit it ends at; `null`: at a frame. */
  readonly to: Earthed | null;
}

/** A case of a wiring by what it is, so a list can name it. */
export type CaseKey =
  | `box:${BoxId}`
  | `dcdb:${BoxId}`
  | `battery:${BoxId | 'ac'}`
  | `combiner:${number}`
  | `board:${number}`
  | `main:${number}`
  | `company:${CompanyCase}`;

/** Something with no way to a pit: a frame of the steel, a case, or a lightning rod. */
export type EarthLost =
  | { readonly of: 'frame'; readonly nth: number }
  | { readonly of: 'case'; readonly key: CaseKey }
  | { readonly of: 'rod'; readonly id: string };

/** A stretch of steel that carries the earth from one of its ends to the other. */
export interface EarthedFrame {
  readonly ends: readonly [ModelPoint, ModelPoint];
  /** No wire leads from it to a pit. */
  readonly lost: boolean;
}

export interface WiringEarth {
  /** The pits that stand: none for what the design does not have. */
  readonly pits: readonly EarthPitStands[];
  readonly wires: readonly EarthWire[];
  readonly frames: readonly EarthedFrame[];
  /** Frames, cases and LAs with no way to a pit, also the cases that have no place. */
  readonly lost: readonly EarthLost[];
}

export interface WiringCables {
  readonly stands: GridStands;
  readonly combinerStands: readonly CombinerStand[];
  readonly combiners: readonly CombinerCable[];
  /** One for each inverter that has a DCDB, in their order. */
  readonly dcdbs: readonly DcdbStand[];
  readonly strings: readonly StringCable[];
  readonly stretches: readonly CableStretch[];
  readonly grid: readonly GridCable[];
  readonly batteries: readonly BatteryCable[];
  /** Strings with no way to their inverter: its place is gone, or nothing leads there. */
  readonly lost: readonly StringId[];
  /** The cables of the grid's side that are not made. */
  readonly gridLost: readonly LostCable[];
  readonly earth: WiringEarth;
}
