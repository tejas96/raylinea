import { canonicalJson } from '../format/same-content';
import type { Roof, StudioDocument } from './document';
import { objectsAtPlaces } from './object-places';
import { documentOn, placesShownOf } from './picture-places';
import type { PicturePlace } from './pictures';
import { roofOverhangM, roofSlopeDeg } from './roof-built';
import { roofKindOf } from './roof-kind';
import { type RoofFacts, roofMaterialNow, roofOwnHeightM, roofShapeNow } from './roof-levels';
import { parapetNow } from './roof-open-edges';

/**
 * What of the design document is the design itself, and what is only how a person looks at it: the picture
 * under it, where the roofs lie on another one, what was asked and answered. The site's own data are left out:
 * what they say stands in the roofs' heights and in the design's year in kWh.
 */
const PART_OF_DESIGN = {
  roofs: true,
  objects: true,
  panels: true,
  steel: true,
  wiring: true,
  bom: true,
  energy: true,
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

export type DrawnRoof = ReturnType<typeof drawnRoof>;
export type DrawnDesign = Pick<StudioDocument, Exclude<DesignPart, 'roofs'>> & {
  readonly roofs: readonly DrawnRoof[];
};

const READ_FIRST = ['straight_down', 'sky', 'own'] as const satisfies readonly PicturePlace[];

/**
 * A roof as it is built: its colour on the screen and the picture it was traced on are not it. What is not stored
 * is written as it reads, so a value of the studio's that a person says is right leaves the roof the same.
 */
function drawnRoof(document: StudioDocument, stored: Roof, facts: RoofFacts) {
  const { colour: _colour, tracedOn: _tracedOn, ...roof } = stored;
  const { byPerson: _byPerson, ...parapet } = parapetNow(document, stored, facts);
  return {
    ...roof,
    kind: { is: roofKindOf(stored), ...roof.kind },
    height: { metres: roofOwnHeightM(document, stored, facts) },
    material: { type: roofMaterialNow(stored), ...roof.material },
    shape: { is: roofShapeNow(stored, facts), ...roof.shape },
    slope: { degrees: roofSlopeDeg(stored, facts) },
    overhang: { metres: roofOverhangM(stored, facts) },
    parapet,
    setback: { metres: roof.setback?.metres ?? facts.setbackM },
  };
}

/** The one picture a design's places are read on, whichever is on the screen: the straight-down one, once opened. */
export function placeRead(document: StudioDocument): PicturePlace {
  const shown = placesShownOf(document);
  const opened = (place: PicturePlace) =>
    place === shown || document.shiftBy?.[place] !== undefined;
  return READ_FIRST.find(opened) ?? shown;
}

/** The design with each thing at its place on that picture: the same whichever is on the screen. */
export function documentRead(document: StudioDocument, facts: RoofFacts): StudioDocument {
  const place = placeRead(document);
  return objectsAtPlaces(document, documentOn(document, place), facts, place);
}

/** The design as it is built, each thing at its place on one picture: the same again after an undo. */
export function drawnOf(document: StudioDocument, facts: RoofFacts): DrawnDesign {
  const placed = documentRead(document, facts);
  const kept = Object.entries(placed).filter(
    ([part, value]) => PART_OF_DESIGN[part as keyof StudioDocument] && value !== undefined,
  );
  return {
    ...(Object.fromEntries(kept) as Pick<StudioDocument, DesignPart>),
    roofs: placed.roofs.map((roof) => drawnRoof(placed, roof, facts)),
  };
}

/**
 * Kept beside a thing, and no part of what is built: its place on other pictures, the sum of the row its steel
 * was made for, a lock against a slip, the layout a roof was filled by, an offer or a warning a person put off,
 * who gave a value and whether a person confirmed it, the numbers given last, which only keep a new string or
 * inverter from an old one's name, and what PVsyst wants to know of a panel or an inverter.
 */
const BESIDE: ReadonlySet<string> = new Set([
  'shiftBy',
  'laid',
  'locked',
  'setups',
  'walkLater',
  'shadeLeft',
  'setBy',
  'tier',
  'confirmed',
  'lastString',
  'lastBox',
  'programNumbers',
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
