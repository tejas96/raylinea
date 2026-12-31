import type { EarthPart } from './cables';
import type { Earthed } from './wiring-shapes';

/** What the drawings for the crew say: the boxes on their walls, the earth, and the LA. */

export interface EquipmentWords {
  /** Over a wall: its letter and the way a person looks who stands before it. `inside`: in the room behind it. */
  readonly look: (letter: string, wayDeg: number, inside: boolean) => string;
  /** Under it: the way that lies at the right, and what a person stands on. */
  readonly before: (rightDeg: number, on: StandsBefore) => string;
  /** To the middle of a box from an end of the wall that the view does not reach. */
  readonly fromEnd: (end: 'left' | 'right', box: string, length: string) => string;
  /** The boxes that stand on a roof, on the ground or in a room, from above. */
  readonly standing: string;
  /** Under it: where on a box its place is measured to. */
  readonly toMiddle: string;
  readonly battery: (numbers: string | null) => string;
  readonly boxes: {
    readonly title: string;
    readonly heads: Readonly<Record<'box' | 'size' | 'low' | 'top', string>>;
    readonly noPlace: string;
  };
  readonly where: {
    readonly title: string;
    readonly heads: Readonly<Record<'box' | 'right' | 'up' | 'looks', string>>;
    readonly looks: (deg: number) => string;
  };
  /** The front of each kind of stand. */
  readonly stand: {
    readonly title: string;
    readonly under: string;
    /** In place of `under`: so many more have no picture here. */
    readonly more: (many: number) => string;
  };
  readonly pipes: string;
  readonly free: {
    readonly title: string;
    readonly beside: string;
    readonly above: string;
    readonly below: string;
    readonly front: string;
  };
  readonly legend: Readonly<Record<'dc' | 'ac' | 'earth', string>>;
  readonly notes: Readonly<Record<'heights' | 'cables' | 'room', string>> & {
    /** No datasheet gives the size of these. */
    readonly ours: (names: readonly string[]) => string;
  };
}

/** What a person stands on before a wall: the ground, a roof by its name, or the floor of the room behind it. */
export type StandsBefore = 'ground' | 'room' | { readonly roof: string };

/** What ends at an earth pit; `second`: the other way of the frames, `combiners`: the boxes out at the panels. */
export type PitFor = Earthed | 'second' | 'combiners';

export interface EarthWords {
  readonly under: string;
  /** Under it on a sheet that shows a large site small. */
  readonly parts: string;
  readonly facts: {
    readonly title: string;
    readonly pits: string;
    readonly apart: string;
    readonly least: string;
    readonly target: string;
    readonly ohms: (ohm: number) => string;
    readonly electrode: string;
    readonly rod: (mm: number, long: string) => string;
  };
  readonly pits: {
    readonly title: string;
    readonly heads: Readonly<Record<'pit' | 'for' | 'cable', string>>;
    readonly takes: (of: PitFor) => string;
    /** Not one cable ends there. */
    readonly none: string;
    /** Beside each thing that no earthing cable is found for. */
    readonly lost: string;
    readonly frames: (many: number) => string;
  };
  readonly where: {
    readonly title: string;
    readonly heads: Readonly<Record<'pit' | 'right' | 'up', string>>;
  };
  /** The earth wires by what they earth, short: the cable schedule says each in full. */
  readonly cables: { readonly title: string } & Readonly<Record<EarthPart, string>>;
  readonly open: Readonly<
    Record<'title' | 'under' | 'cable' | 'cover' | 'electrode' | 'fill', string>
  >;
  readonly legend: Readonly<
    Record<'cable' | 'steel' | 'strip' | 'la' | 'pit' | 'joint' | 'lost' | 'joins' | 'box', string>
  >;
  readonly notes: Readonly<Record<'measure' | 'twice' | 'seeCables', string>> & {
    /** Why the wire of the frames is as thick as it is. */
    readonly thick: (size: string) => string;
    readonly strip: (length: string) => string;
  };
}

export interface LightningWords {
  readonly under: string;
  /** Some LAs by their numbers; `null`: the only one. */
  readonly la: (numbers: string | null) => string;
  /** More of them than their numbers have room for. */
  readonly las: (many: number) => string;
  /** The side view, by the side of the house that a person stands on. */
  readonly side: (fromDeg: number) => string;
  readonly sideUnder: string;
  readonly ground: string;
  readonly panels: string;
  /** A note: so many heights of roofs have no room beside a side view. */
  readonly moreHeights: (many: number) => string;
  readonly list: {
    readonly title: string;
    readonly heads: Readonly<Record<'la' | 'on' | 'rod' | 'top' | 'right' | 'up', string>>;
  };
  /** What it stands on; `null`: the ground. */
  readonly on: (roof: string | null) => string;
  readonly facts: {
    readonly title: string;
    readonly many: string;
    readonly strip: string;
    readonly saddles: string;
    readonly each: (length: string) => string;
    readonly link: string;
    readonly high: (length: string) => string;
    readonly pit: string;
  };
  /** Its list has no room here. */
  readonly listed: string;
  readonly legend: Readonly<Record<'la' | 'strip' | 'behind' | 'pit', string>>;
  readonly notes: Readonly<Record<'zone' | 'ways' | 'mms', string>> & {
    readonly apart: (length: string) => string;
    /** Of these both strips lie in one trench. */
    readonly oneWay: (names: string) => string;
    /** What stands higher than every LA, and how many more do. */
    readonly over: (names: readonly string[], more: number) => string;
    /** These have no strip to a pit. */
    readonly noWay: (names: string) => string;
  };
}

export interface BuildWords {
  readonly equipment: EquipmentWords;
  readonly earth: EarthWords;
  readonly lightning: LightningWords;
}
