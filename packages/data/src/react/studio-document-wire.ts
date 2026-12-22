import { REQUEST_BODY_MAX_BYTES } from '@raylinea/contracts';
import {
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

const saveBytesOf = (document: StudioDocument): number =>
  new TextEncoder().encode(JSON.stringify(wireDocument(document))).length + SAVE_ROOM_BYTES;

/**
 * The document's save stays under what the api takes (`T-M05-003`): roofs, things, rows and wiring each fit
 * at their caps, but not all at once, so a change past it is refused before it is sent.
 */
export const fitsSave = (document: StudioDocument): boolean =>
  saveBytesOf(document) <= REQUEST_BODY_MAX_BYTES;
