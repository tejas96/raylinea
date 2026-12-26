import type { Roof } from './document';
import type { EmptyPlace, EmptyReason } from './empty-why';
import type { GroundPoint } from './ground';
import type { GroundShape, KnownHold } from './panel-layout';
import type { RoofAsk } from './panel-offers-ask';
import type { OfferWork } from './panel-offers-work';
import type { PanelRoom, RoofRooms } from './panel-room';
import type { PanelKind, PanelRow } from './panels';
import { shapeOf } from './roof-polygons';

/** One place of a roof, as each reason it may be empty for is read. */

export interface EmptyAsk {
  readonly on: string;
  readonly at: GroundPoint;
  /** How far a finger may be off the place it means, on the ground. */
  readonly reachM: number;
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  /** The panel the step lays with, and how it lays this roof. */
  readonly kind: PanelKind;
  readonly ask: RoofAsk;
}

/** A place read on one room of its roof. */
export interface Read {
  readonly work: OfferWork;
  readonly asked: EmptyAsk;
  readonly rooms: RoofRooms;
  readonly room: PanelRoom;
  readonly roof: Roof;
  readonly hold: KnownHold;
  /** The rows on this roof. */
  readonly rows: readonly PanelRow[];
}

export type Found = Pick<EmptyPlace, 'reason' | 'ground'>;
export const found = (reason: EmptyReason, ground: readonly GroundShape[]): Found => ({
  reason,
  ground,
});

/** The ground panels may use on the place's room. */
export const usableShapes = (room: PanelRoom) => room.usable.map(shapeOf);
