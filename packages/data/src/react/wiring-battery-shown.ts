import type { Backup, BatteryPick, BoxId, StudioWiring, WiredBattery } from '@raylinea/domain';
import type { InverterNamed } from './wiring-inverter-name';

/** What the cards of a battery show (`T-M05-006`), as values: the page says the words. */

/** Whether it works where it is offered or stands: as it is, only with another inverter that has a port for it, or not. */
export type BatteryFits = 'here' | 'with_hybrid' | 'no';

/** So many units of a battery, and what still runs with them in a power cut. */
export interface BatteryTile {
  readonly pick: BatteryPick;
  readonly brand: string;
  readonly model: string;
  /** What comes out of them all; `null` while the datasheet does not say. */
  readonly kwh: number | null;
  /** `null`: the house still goes dark. */
  readonly backup: Backup | null;
  readonly fits: BatteryFits;
  readonly picked: boolean;
}

export const samePick = (a: BatteryPick, b: BatteryPick): boolean =>
  a.key === b.key && a.count === b.count;

/** The battery that stands, as one that could be picked. */
export const standingPick = ({ item, count }: WiredBattery): BatteryPick => ({
  key: item ?? STANDS,
  count,
});
/** The key of one that is in no catalog. */
const STANDS = 'stands';

/** Where the battery picked would stand: found, still looked for, or nowhere is free. */
export type BatteryRoom = 'found' | 'coming' | 'none';

/** What still runs in a power cut: no battery, or one of two. */
export interface BatteryCardView {
  /** `null`: at the AC board of small inverters alone. */
  readonly box: BoxId | null;
  /** `null` with one inverter: it needs no number. */
  readonly nth: number | null;
  readonly inverterKw: number | null;
  /** The battery that stands comes first, else the studio's own pick and twice as many of it. */
  readonly tiles: readonly BatteryTile[];
  /** One stands now. */
  readonly has: boolean;
  /** Nothing is picked: the house goes dark. */
  readonly without: boolean;
  /** So many batteries of the catalog can be used here. */
  readonly all: number;
  /** One of them is not among the tiles. */
  readonly more: boolean;
  /** The catalog is still read. */
  readonly coming: boolean;
  /** A switch comes with it that cuts the house off the street line. */
  readonly brings: boolean;
  readonly room: BatteryRoom;
  /** The catalog or the place could not be read. */
  readonly failed: boolean;
  /** No line comes to the house: it runs it every night, not only in a power cut. */
  readonly offGrid: boolean;
}

/** Every battery that can be used at an inverter, those that need no other inverter first. */
export interface BatteriesView {
  /** No line comes to the house: a power cut is no word for it. */
  readonly offGrid: boolean;
  readonly rows: readonly BatteryTile[] | null;
  readonly failed: boolean;
}

/** A battery that needs an inverter with a port for it. */
export interface HybridView {
  readonly battery: BatteryTile;
  readonly hybrid: InverterNamed;
  readonly inverterKw: number | null;
  /** Another battery works with the inverter that stands. */
  readonly other: boolean;
  /** Its panels and its strings with the new inverter; `null` while they are worked out. */
  readonly panels: number | null;
  readonly strings: number | null;
  /** They are as many as the inverter has that goes. */
  readonly keeps: boolean;
  /** Other inverters stand: they share the roof with it anew. */
  readonly beside: boolean;
  /** The panels cannot go on it. */
  readonly refused: boolean;
  readonly room: BatteryRoom;
  readonly failed: boolean;
}

/** The batteries of an offer off the grid: each with as many units as a night needs. */
export interface AloneView {
  readonly tiles: readonly BatteryTile[];
  readonly more: boolean;
  readonly coming: boolean;
  readonly room: BatteryRoom;
  readonly failed: boolean;
}

/** The model of the inverter that stands there; `null`: none stands. */
export const specOf = ({ boxes, models }: StudioWiring, id: BoxId) => {
  const model = boxes.find((box) => box.id === id)?.model;
  return models.find((each) => each.id === model) ?? null;
};
