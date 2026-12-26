import {
  type GroundPoint,
  type LengthTyped,
  lengthTyped,
  type MeasurementSystem,
  type ModelPoint,
  type RodOver,
  type SafetyAsked,
  type SafetyItem,
  type SafetyKind,
  type SightAt,
} from '@raylinea/domain';
import type { PointerScale } from './roof-step-view';

/** Safety and free space, as the screen draws it. */

/** A length on its slider, in metres. */
export interface LengthOnSlider {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** The most that may be typed: past the slider's end, up to what a design holds. */
  readonly mostM: number;
}

/** Such a length as its box takes it. */
export const sliderLengthTyped = (
  { value, min, mostM }: LengthOnSlider,
  units: MeasurementSystem,
): LengthTyped => lengthTyped(value, { min, max: mostM }, units);

/** The part at the foot: the walkway's width, and what the others stand at. */
export interface SafetyView {
  readonly way: LengthOnSlider;
  /** Rows stand nearer to one another than this: a new layout alone keeps it. */
  readonly newRowsOnly: boolean;
  /** The edge gap of the roof the panels stand on, changed in the Roof step. */
  readonly edgeGap: { readonly roof: string; readonly metres: number } | null;
  readonly counts: Readonly<Record<SafetyKind, number>>;
}

/** The roof waits for one of them. */
export interface SafetyDrawView {
  readonly what: SafetyKind;
  /** For a rail: how many edges still have nothing that stops a fall. */
  readonly open: number;
  /** The edge just tapped for a rail has a wall already. */
  readonly onWall: boolean;
  /** How many of them stand on the design now. */
  readonly count: number;
}

/** One of them, picked. */
export interface SafetyItemView {
  readonly item: SafetyItem;
  readonly height: LengthOnSlider | null;
  /** How long a rail or a lifeline is. */
  readonly metres: number | null;
  readonly areaM2: number | null;
  /** A rod's top against the panels of its roof: lower is said as a warning. */
  readonly over: RodOver | null;
}

export interface SafetyMoves {
  readonly openSafety: () => void;
  readonly slideWay: (metres: number) => void;
  readonly keepWay: () => void;
  readonly setWay: (metres: number) => void;
  /** A tile pressed: the roof waits for it. `back`: the Structure step asked, and gets the foot back. */
  readonly drawSafety: (asked: SafetyAsked) => void;
  /** A rail along every edge where nothing stops a fall: of every roof, or of the ones named. */
  readonly railAll: (roofs?: readonly string[]) => void;
  /** A press on the model while a line or an area is drawn: `false` where it is not the drawing's. */
  readonly drawDown: (sight: SightAt) => boolean;
  readonly drawTo: (sight: SightAt) => void;
  readonly drawUp: (keeps: boolean) => void;
  /** A tap while a rail or a rod is put on the roof. */
  readonly drawTap: (sight: SightAt, scale: PointerScale | undefined) => void;
  readonly slideHeight: (metres: number) => void;
  readonly keepHeight: () => void;
  readonly setHeight: (metres: number) => void;
  readonly removeItem: () => void;
}

/** What the scene draws of it. */
export interface SafetyDrawn {
  readonly lines: readonly {
    readonly id: string;
    readonly kind: 'rail' | 'lifeline';
    readonly from: ModelPoint;
    readonly to: ModelPoint;
    /** How high its top stands over the roof's floor, and the wall it stands on; 0 with none. */
    readonly heightM: number;
    readonly wallM: number;
    readonly picked: boolean;
  }[];
  readonly rods: readonly {
    readonly id: string;
    readonly at: ModelPoint;
    readonly heightM: number;
    readonly picked: boolean;
  }[];
  readonly areas: readonly {
    readonly id: string;
    readonly corners: readonly ModelPoint[];
    readonly picked: boolean;
  }[];
  /** The edges with nothing that stops a fall, while something speaks of them. */
  readonly open: readonly (readonly [ModelPoint, ModelPoint])[];
}

/** A line or an area as it is drawn now, before the release. */
export interface SafetyHeld {
  readonly on: string;
  readonly from: GroundPoint;
  readonly to: GroundPoint;
}
