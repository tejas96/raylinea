import {
  type Coordinate,
  type GroundPoint,
  mirroredOf,
  mirrorRoofAt,
  type NoBetter,
  type ObjectRows,
  type ObjectsStepState,
  objectsOf,
  type Roof,
  type RoofScene,
  type RoomFor,
  rowsFitting,
  type SiteObject,
  type StudioDocument,
} from '@raylinea/domain';
import { bestSpotOf, roomForCopies, roomOn } from '@raylinea/domain/studio-kernel';
import {
  type BestRests,
  NO_PREVIEW,
  type ObjectsPreview,
  oneCopy,
  rowsCopies,
} from './objects-preview';
import { shiftsOf } from './objects-shifts';

/**
 * The glass copies of the job in hand, worked from the design as it is now: Undo, Redo or a drag of the
 * thing itself works them again, so what is placed is always what shows.
 */

/** The 3D model as drawn, and its roofs' places on screen. */
interface Drawn {
  readonly scene: RoofScene;
  readonly shownRoofs: readonly Roof[];
}

/** The walls along a roof's edges, as they lie in the design: the 3D model's, off the picture's shift. */
function wallsOn(
  document: StudioDocument,
  on: string | undefined,
  { scene, shownRoofs }: Drawn,
): readonly (readonly GroundPoint[])[] {
  const index = document.roofs.findIndex((roof) => roof.id === on);
  if (index < 0) return [];
  const { east, north } = shiftsOf(document, shownRoofs)(on);
  return scene.prisms
    .filter(({ roof, part }) => roof === index && part === 'parapet')
    .map(({ outer }) => outer.map((p) => ({ east: p.east - east, north: p.north - north })));
}

/** Whether a copy of a thing has room, on its roof or on the ground. */
export const roomForCopiesOf =
  (drawn: Drawn) =>
  (document: StudioDocument, object: SiteObject): RoomFor =>
    roomForCopies(document, object, wallsOn(document, object.on, drawn));

const roofOf = (document: StudioDocument, object: SiteObject): readonly GroundPoint[] | null =>
  document.roofs.find((roof) => roof.id === object.on)?.corners ?? null;

/**
 * Mirror's copy across the line a tap meant: of the thing's own roof, or for a thing on the ground of the
 * roof tapped or nearest. A copy with no room is refused.
 */
function mirrored(document: StudioDocument, object: SiteObject, tap: GroundPoint, drawn: Drawn) {
  const roofs = document.roofs.map((roof) => roof.corners);
  const across = roofOf(document, object) ?? roofs[mirrorRoofAt(roofs, tap) ?? -1] ?? null;
  const copy = across === null ? null : mirroredOf(object, across, tap, 'ghost:mirror');
  if (copy === null) return null;
  return roomForCopiesOf(drawn)(document, object)(copy) ?? copy;
}

/** The thing itself where it shades its roof least. */
function bestPlaced(
  document: StudioDocument,
  object: SiteObject,
  corners: readonly GroundPoint[],
  place: Coordinate,
  drawn: Drawn,
): SiteObject | NoBetter {
  const best = bestSpotOf(object, corners, {
    place,
    year: new Date().getUTCFullYear(),
    roomFor: roomOn(document, object, wallsOn(document, object.on, drawn), { isMoved: true }),
  });
  return best.kind === 'at' ? { ...object, id: 'ghost:best', at: best.at } : best.kind;
}

/** What the job in hand shows of the picked thing; nothing with no such job. */
export function previewFor(input: {
  readonly document: StudioDocument | null;
  /** The picked thing on the design; `null` with none. */
  readonly object: SiteObject | null;
  readonly panel: ObjectsStepState['panel'];
  readonly job: ObjectsStepState['job'];
  readonly rows: ObjectRows;
  readonly place: Coordinate | null;
  readonly drawn: Drawn;
}): ObjectsPreview {
  const { document, object, job, rows, place, drawn } = input;
  if (document === null || object === null) return NO_PREVIEW;
  const roof = roofOf(document, object);
  if (input.panel === 'rows') {
    const things = objectsOf(document);
    const roomFor = roomForCopiesOf(drawn)(document, object);
    return rowsCopies(rowsFitting(object, rows, { roof, things, roomFor }), things.length);
  }
  if (job?.kind === 'mirror') {
    const { tap } = job;
    return oneCopy('mirror', tap === undefined ? null : mirrored(document, object, tap, drawn));
  }
  if (job?.kind === 'best' && roof !== null && place !== null) {
    return oneCopy('best', bestPlaced(document, object, roof, place, drawn));
  }
  return NO_PREVIEW;
}

/** Why Best spot rests for a thing; `null` where it can look. */
export function bestRestsOf(object: SiteObject | null, place: Coordinate | null): BestRests | null {
  if (object !== null && object.on === undefined) return 'ground';
  return place === null ? 'no_place' : null;
}
