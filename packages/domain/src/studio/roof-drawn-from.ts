import type { Roof, StudioDocument } from './document';
import { objectsSettled, objectTaken } from './objects-edit';
import { ROOF_HEIGHT_MAX_M, ROOF_HEIGHT_MIN_M } from './roof-height';
import { roofPlaceOf } from './roof-kind';
import { type RoofFacts, roofFloorM } from './roof-levels';
import type { RoofMeeting } from './roof-meeting';
import type { RoofKind } from './roof-parts';
import type { RoofBecame } from './roof-said';

/**
 * What a drawing the Objects step began is of: a thing made a roof, or a stair room. The person has said
 * it, so where the closed roof stands on another it is that, whatever its size would have the studio guess.
 */
export type DrawnFrom =
  | {
      readonly as: Extract<RoofKind, 'stair_room'>;
      /** The size a stair room usually has: what Type the size opens at. */
      readonly size?: { readonly length: number; readonly width: number };
      /** The found thing it is drawn from, by the finder's key: it is answered only as the roof closes. */
      readonly find?: string;
    }
  | {
      readonly as: Extract<RoofKind, 'upper_floor'>;
      /** The thing it is drawn from, by id: it goes only as the roof closes. */
      readonly thing: string;
      /** The roof the thing stands on, by id; `null` on the ground. */
      readonly on: string | null;
      /** How high its top stands above that roof's top, or above the ground: the roof keeps that top. */
      readonly overM: number;
    };

/**
 * What a shape begun anew is drawn from: no longer the thing it was, so that thing stays. A stair room is
 * one still, and opens at a stair room's size.
 */
export function drawnAnew(from: DrawnFrom | undefined): DrawnFrom | undefined {
  if (from?.as !== 'stair_room') return undefined;
  const { find: _was, ...room } = from;
  return room;
}

/** The document once that roof stands: what it was drawn from is on it no more, in the same change. */
export function drawnTaken(document: StudioDocument, from: DrawnFrom | undefined): StudioDocument {
  if (from?.as === 'upper_floor') return objectTaken(document, from.thing);
  return from?.find === undefined ? document : objectsSettled(document, [from.find]);
}

/** How a roof drawn from the Objects step meets the others: as what it is, never joined with one by itself. */
export function meetingDrawn(meeting: RoofMeeting, from: DrawnFrom | undefined): RoofMeeting {
  if (from === undefined) return meeting;
  if (meeting.on === null) return { ...meeting, joinFirst: false };
  const { as } = from;
  const rest = meeting.choices.filter((choice) => choice !== as);
  const toCheck = meeting.toCheck && as === 'stair_room';
  return { ...meeting, kind: as, choices: [as, ...rest], joinFirst: false, toCheck };
}

/** What such a roof could not be as the Objects step had it: a stair room off every roof, a thing too low. */
export function unlikeDrawn(
  roof: Roof,
  on: number | null,
  from: DrawnFrom | undefined,
): RoofBecame['unlike'] {
  if (from?.as === 'stair_room') return on === null ? 'off_roof' : null;
  const raised = roof.height?.setBy === 'system' && roof.height.metres === ROOF_HEIGHT_MIN_M;
  return from !== undefined && raised ? 'raised' : null;
}

/**
 * That roof, placed: at the height the thing's top stood, counted from the roof under it. Drawn from no
 * thing, its kind is the one the person picked, never the studio's guess.
 */
export function placedDrawn(
  document: StudioDocument,
  roof: Roof,
  on: number | null,
  from: DrawnFrom | undefined,
  facts: RoofFacts,
): Roof {
  if (from === undefined) return roof;
  if (from.as === 'stair_room') {
    return roof.kind?.is === from.as ? { ...roof, kind: { is: from.as, setBy: 'person' } } : roof;
  }
  const floorM = (roof: number | null) =>
    roof === null || roof < 0 ? 0 : roofFloorM(document, roof, facts);
  const stood = from.on === null ? null : roofPlaceOf(document, from.on);
  const metres = Math.round((floorM(stood) + from.overM - floorM(on)) * 100) / 100;
  const held = Math.min(Math.max(metres, ROOF_HEIGHT_MIN_M), ROOF_HEIGHT_MAX_M);
  // Lifted to what a roof can stand at, the height is the studio's, not the thing's.
  return { ...roof, height: { metres: held, setBy: held === metres ? 'person' : 'system' } };
}
