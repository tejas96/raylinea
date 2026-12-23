import { REQUEST_BODY_MAX_BYTES } from '@raylinea/contracts';
import {
  type History,
  objectToCentimetre,
  panelsToCentimetre,
  roofToCentimetre,
  type StudioDocument,
  steelToCentimetre,
  wiringToCentimetre,
} from '@raylinea/domain';

/**
 * The design document as the save sends it: the studio holds its lists read-only, the wire takes
 * plain arrays, and roofs, things, panels and the places of the steel and the wiring are kept to the
 * centimetre (E032). A design with no steel or no wiring sends no such key.
 */
export function wireDocument({
  roofs,
  objects,
  objectsSettled,
  panels,
  steel,
  wiring,
  ...document
}: StudioDocument) {
  return {
    ...document,
    roofs: roofs.map(wireRoof),
    ...(objects === undefined ? {} : { objects: objects.map(wireObject) }),
    ...(objectsSettled === undefined ? {} : { objectsSettled: [...objectsSettled] }),
    ...(panels === undefined ? {} : { panels: panelsToCentimetre(panels) }),
    ...(steel === undefined ? {} : { steel: steelToCentimetre(steel, panels?.rows ?? []) }),
    ...(wiring === undefined ? {} : { wiring: wiringToCentimetre(wiring) }),
  };
}

/** A thing on the wire, kept to the centimetre, its outline a plain array. */
function wireObject(object: NonNullable<StudioDocument['objects']>[number]) {
  const { outline, ...rest } = objectToCentimetre(object);
  return outline === undefined ? rest : { ...rest, outline: [...outline] };
}

/** A roof on the wire, kept to the centimetre (E032). */
function wireRoof(drawn: StudioDocument['roofs'][number]) {
  const { sides, shape, curves, ...roof } = roofToCentimetre(drawn);
  const lists = { corners: [...roof.corners], edges: [...roof.edges] };
  return {
    ...roof,
    ...lists,
    ...(sides === undefined ? {} : { sides: [...sides] }),
    ...(curves === undefined ? {} : { curves: [...curves] }),
    ...(shape === undefined ? {} : { shape: wireShape(shape) }),
  };
}

function wireShape({ faces, ...shape }: NonNullable<StudioDocument['roofs'][number]['shape']>) {
  if (faces === undefined) return shape;
  return { ...shape, faces: faces.map((face) => ({ ...face, corners: [...face.corners] })) };
}

/** The room a save takes beside its document: the version it started from and its opening. */
const SAVE_ROOM_BYTES = 256;

/**
 * The most a change may bring a design to; one already past it may still be saved smaller, or put back as
 * it was (`fitsSave`). Smaller than what the api takes (`REQUEST_BODY_MAX_BYTES`): while a release rolls,
 * an api from before it may answer, and it takes 1 MB (`CLAUDE.md` §8).
 */
const STUDIO_SAVE_MAX_BYTES = 1_048_576;

const saveBytesOf = (document: StudioDocument): number =>
  new TextEncoder().encode(JSON.stringify(wireDocument(document))).length + SAVE_ROOM_BYTES;

/**
 * The document's save stays under the size limit (`T-M05-003`): roofs and things each fit at their
 * caps, but not both at once, so a change past it is refused before it is sent. A change that makes a
 * design past it smaller is kept: it is the way back under it. So is an Undo or a Redo: the design was
 * that big before.
 */
export function fitsSave(
  document: StudioDocument,
  before: History<StudioDocument> | null,
): boolean {
  const bytes = saveBytesOf(document);
  if (bytes <= STUDIO_SAVE_MAX_BYTES) return true;
  if (before === null || bytes > REQUEST_BODY_MAX_BYTES) return false;
  const back = document === before.past.at(-1) || document === before.future[0];
  return back || bytes < saveBytesOf(before.present);
}
