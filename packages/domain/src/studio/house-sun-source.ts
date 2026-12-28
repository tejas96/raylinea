import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { SHADE_SOURCES_SHOWN, type ShadeSource } from './house-sun-facts';
import { objectsAtPlaces } from './object-places';
import { objectsOf } from './objects-edit';
import { OBJECT_PRISM_ROOF, objectSolidGround } from './objects-shade';
import type { PanelDesign } from './panel-work';
import { roofKindOf } from './roof-kind';
import type { ScenePrism } from './roof-scene';
import { pointInside } from './roof-shape';
import { distanceToRing } from './site-grid';
import { objectKindOf } from './site-objects';
import type { DrawnRoofs } from './site-sun-blockers';

/** What stands at a spot that keeps the sun from a panel. */

/** The model is read cell by cell: a spot at a thing's side may lie this far off its ground. */
const NEXT_TO_M = 0.4;

/** The design at the places its shade model is read at: on the scan each roof and thing stands at its true place. */
function atShadePlaces({ document, facts, drawn }: PanelDesign): StudioDocument {
  if (drawn === null) return document;
  const roofs = document.roofs.map((roof, i) => ({
    ...roof,
    corners: drawn.roofs[i]?.corners ?? roof.corners,
  }));
  return objectsAtPlaces(document, { ...document, roofs }, facts);
}

/** The drawn solids that make up a roof, for the one who looks at it: its body and its walls. */
const isOfRoof = ({ part, roof }: ScenePrism) =>
  roof !== OBJECT_PRISM_ROOF && (part === 'body' || part === 'parapet');

/**
 * Names what stands at a spot and keeps the sun from a panel at the height `panelM`; `null` for a small part of the
 * system itself, an inverter or a lightning rod.
 */
export function shadeNamerOf(
  design: PanelDesign,
  drawn: DrawnRoofs,
): (at: GroundPoint, panelM: number) => ShadeSource | null {
  const placed = atShadePlaces(design);
  const things = objectsOf(placed).map((object) => ({
    kind: objectKindOf(object.kind),
    ring: objectSolidGround(object),
  }));
  const small = drawn.prisms.filter(({ roof }) => roof === OBJECT_PRISM_ROOF);
  const solids = drawn.prisms.filter(isOfRoof).sort((one, other) => other.topM - one.topM);
  const near = (at: GroundPoint, ring: readonly GroundPoint[]) =>
    pointInside(at, ring) || distanceToRing(at, ring) <= NEXT_TO_M;
  return (at, panelM) => {
    const thing = things.find(({ ring }) => near(at, ring));
    if (thing !== undefined) return thing.kind;
    if (small.some(({ outer }) => near(at, outer))) return null;
    const roofs = placed.roofs.filter(({ corners }) => near(at, corners));
    // A stair room stands on another roof: the spot lies in both.
    if (roofs.some((roof) => roofKindOf(roof) === 'stair_room')) return 'stair_room';
    // The wall of a roof above the panels is a part of that roof, not the wall round them.
    const tallest = solids.find(({ outer }) => near(at, outer));
    if (tallest?.part === 'parapet' && tallest.footM <= panelM) return 'parapet';
    return roofs.length > 0 ? 'roof' : 'around';
  };
}

/** Under this share of all the shade a source is not worth its name. */
const LEAST_SHARE = 0.1;

/** What takes the most of the sun, the largest first. */
export function chiefSources(taken: ReadonlyMap<ShadeSource, number>): readonly ShadeSource[] {
  const all = [...taken.values()].reduce((sum, each) => sum + each, 0);
  return [...taken]
    .filter(([, share]) => all > 0 && share >= all * LEAST_SHARE)
    .sort(([, one], [, other]) => other - one)
    .slice(0, SHADE_SOURCES_SHOWN)
    .map(([source]) => source);
}
