import { canonicalJson } from '../format/same-content';
import type { Roof, StudioDocument } from './document';
import { objectsAtPlaces } from './object-places';
import { documentOn, placesShownOf } from './picture-places';
import type { PicturePlace } from './pictures';
import type { RoofFacts } from './roof-levels';

/**
 * What of the design document is the design itself, and what is only how a person looks at it: the picture
 * under it, where the roofs lie on another one, what was asked and answered. The site's own data are left out:
 * what they say stands in the roofs' heights and in the design's energy.
 */
const PART_OF_DESIGN = {
  roofs: true,
  objects: true,
  panels: true,
  steel: true,
  wiring: true,
  bom: true,
  schemaVersion: false,
  picture: false,
  drawnOn: false,
  pictureScale: false,
  ownPicture: false,
  plan: false,
  stairsSkipped: false,
  flatRoofs: false,
  site: false,
  linesOf: false,
  shiftBy: false,
  truePlaceBy: false,
  objectsSettled: false,
  objectShiftBy: false,
} as const satisfies Record<keyof StudioDocument, boolean>;

type DesignPart = {
  [K in keyof typeof PART_OF_DESIGN]: (typeof PART_OF_DESIGN)[K] extends true ? K : never;
}[keyof typeof PART_OF_DESIGN];

/** A roof as it is built: its colour on the screen and the picture it was traced on are not it. */
export type DrawnRoof = Omit<Roof, 'colour' | 'tracedOn'>;
export type DrawnDesign = Pick<StudioDocument, Exclude<DesignPart, 'roofs'>> & {
  readonly roofs: readonly DrawnRoof[];
};

const READ_FIRST = ['straight_down', 'sky', 'own'] as const satisfies readonly PicturePlace[];

const drawnRoof = ({ colour: _colour, tracedOn: _tracedOn, ...roof }: Roof): DrawnRoof => roof;

/** The one picture a design's places are read on, whichever is on the screen: the straight-down one, once opened. */
function placeRead(document: StudioDocument): PicturePlace {
  const shown = placesShownOf(document);
  const opened = (place: PicturePlace) =>
    place === shown || document.shiftBy?.[place] !== undefined;
  return READ_FIRST.find(opened) ?? shown;
}

/**
 * The design as it is built, each thing at its place on one picture: the same whichever is on the screen, and
 * the same again after an undo.
 */
export function drawnOf(document: StudioDocument, facts: RoofFacts): DrawnDesign {
  const place = placeRead(document);
  const placed = objectsAtPlaces(document, documentOn(document, place), facts, place);
  const kept = Object.entries(placed).filter(
    ([part, value]) => PART_OF_DESIGN[part as keyof StudioDocument] && value !== undefined,
  );
  return {
    ...(Object.fromEntries(kept) as Pick<StudioDocument, DesignPart>),
    roofs: placed.roofs.map(drawnRoof),
  };
}

/**
 * Kept beside a thing, and no part of what is built: its place on other pictures, the sum of the row its steel
 * was made for, a lock against a slip, the layout a roof was filled by, and an offer or a warning a person put
 * off.
 */
const BESIDE: ReadonlySet<string> = new Set([
  'shiftBy',
  'laid',
  'locked',
  'setups',
  'walkLater',
  'shadeLeft',
]);
/** A place is kept to the centimetre: one moved to another picture and back comes home to it. */
const PLACE_KEYS: ReadonlySet<string> = new Set(['east', 'north']);

function asBuilt(key: string, held: unknown): unknown {
  if (BESIDE.has(key)) return undefined;
  if (typeof held !== 'number') return held;
  const steps = PLACE_KEYS.has(key) ? 100 : 1000;
  return Math.round(held * steps) / steps + 0;
}

/** Any part of a design as one text: two that are the same thing built have the same text. */
export const drawnText = (drawn: unknown): string =>
  canonicalJson(JSON.parse(JSON.stringify(drawn, asBuilt)));
