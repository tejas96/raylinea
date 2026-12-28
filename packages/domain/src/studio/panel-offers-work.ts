import type { Coordinate } from '../format/areas';
import type { PlaneShare } from './panel-energy';
import type { RowDraft } from './panel-layout';
import { type PanelRoom, panelRoomsOf, type RoofRooms, type RoomsAs } from './panel-room';
import type { RoomInput } from './panel-room-blocks';
import { type PanelSize, rowLayOf } from './panel-rows';
import type { RowStanding } from './panel-sun';
import { type PanelSunMap, panelSunMapOf } from './panel-sun-map';
import { type WinterGap, winterGapOf } from './panel-winter-gap';
import { planeShareBySun } from './plane-share-by-sun';
import type { SunBlockers } from './site-sun-blockers';
import { type SunSample, yearSunSamples } from './site-sunlight';

/** What a design is laid from, and what is worked out once for it and read by every layout. */

export interface OfferInput extends RoomInput {
  readonly place: Coordinate;
  readonly year: number;
  /** The site's one shade model; `null` where nothing casts. */
  readonly blockers: SunBlockers | null;
  /** By roof: from the picture's place to the shade model's, and how much higher it stands there. */
  readonly stepOf: (roof: number) => RowStanding['step'];
  /** What a plane makes of the best one; `null` until the energy source has answered. */
  readonly planeShare: PlaneShare | null;
}

/** What is worked out once for a design and read by every layout of it. */
export interface OfferWork {
  readonly input: OfferInput;
  readonly roofs: readonly RoofRooms[];
  /** The same roofs as an ask would have them, measured or railed, worked out the first time. */
  readonly roomsFor: (ask: RoomsAs) => readonly RoofRooms[];
  readonly samples: readonly SunSample[];
  readonly winterGap: WinterGap;
  readonly planeShare: PlaneShare;
  readonly sunMaps: Map<string, PanelSunMap>;
}

export function offerWorkOf(input: OfferInput): OfferWork {
  const samples = yearSunSamples(input.place, input.year);
  const skyShare = input.blockers?.sky.share ?? 0;
  const roofs = panelRoomsOf(input);
  const others = new Map<string, readonly RoofRooms[]>();
  return {
    input,
    roofs,
    roomsFor: ({ measured = false, railed = false }) => {
      if (!measured && !railed) return roofs;
      const key = `${measured}:${railed}`;
      const known = others.get(key) ?? panelRoomsOf(input, { measured, railed });
      others.set(key, known);
      return known;
    },
    samples,
    winterGap: winterGapOf(input.place, input.panel, input.year),
    planeShare: input.planeShare ?? planeShareBySun(samples, skyShare, input.place.latitude),
    sunMaps: new Map(),
  };
}

/** How far over a low edge the sun is read before any row stands: about a panel's middle. */
const EYE_OVER_LOW_M = 0.3;
export function sunMapOf(work: OfferWork, room: PanelRoom, lowM: number): PanelSunMap {
  const key = `${room.roof}:${room.side ?? '-'}:${lowM.toFixed(2)}`;
  const known = work.sunMaps.get(key);
  if (known !== undefined) return known;
  const step = work.input.stepOf(room.roof);
  const map = panelSunMapOf(work.input.blockers, room, step, lowM + EYE_OVER_LOW_M, work.samples);
  work.sunMaps.set(key, map);
  return map;
}

/** A row as it stands in a room of its roof. */
export const standingIn = (
  work: OfferWork,
  room: PanelRoom,
  row: RowDraft,
  size: PanelSize,
): RowStanding => ({
  row,
  lay: rowLayOf(row, size, room.ground),
  ground: room.ground,
  deck: room.deck,
  step: work.input.stepOf(room.roof),
});
