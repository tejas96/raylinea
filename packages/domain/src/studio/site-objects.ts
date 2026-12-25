import type { ProvenanceTier } from '../format/qualified';
import { type GroundPoint, savedPoint } from './ground';
import { type ObjectKindFacts, type ObjectTab, PLAIN_SHADE } from './object-kind-facts';
import { ROOF_KINDS } from './object-kinds-roof';
import { ROUND_KINDS } from './object-kinds-round';
import type { SetMetres, ValueSetter } from './roof-parts';

/**
 * What stands on or round the roof (the Objects step): a tank, a tree, a neighbour's
 * block. Each is stored on the design document with where it stands, its size and who set each
 * value; the kind list below says how each kind looks and behaves before a person changes it.
 */

/** A design holds at most this many things: a big factory roof's vents and units fit with room. */
export const OBJECTS_MAX = 500;
/** A stored design is read with up to this many; a save over it is refused. */
export const OBJECTS_READ_MAX = 500;
/**
 * How many found things a design remembers as answered (added, kept or removed): one for each
 * thing a design can hold. With the caps below it keeps a design at every cap — roofs and things —
 * under the save's size limit.
 */
export const OBJECTS_SETTLED_MAX = 500;
/** A found thing's key: its kind and its place, short enough for the save's size limit (`foundKeyOf`). */
export const OBJECT_FOUND_KEY_MAX = 24;
/** A thing's shape in plan, as a person sets it (the POC's Shape): a box, or round. */
export const OBJECT_SHAPES = ['box', 'round'] as const;
export type ObjectShape = (typeof OBJECT_SHAPES)[number];
/** A thing's width or depth: a thin pipe up to a transmission line's span. */
export const OBJECT_SIZE_MIN_M = 0.05;
export const OBJECT_SIZE_MAX_M = 200;
/** A thing's height: a flat hatch up to a wind turbine or a mast. */
export const OBJECT_HEIGHT_MIN_M = 0.05;
export const OBJECT_HEIGHT_MAX_M = 150;
/** The gap panels keep round a thing. */
export const OBJECT_KEEP_CLEAR_MAX_M = 20;
/** A neighbour's outline read from the scan: 3 to this many corners. */
export const OBJECT_OUTLINE_CORNERS_MAX = 24;
/** How many outline corners a design's things hold in all, for the save's size limit. */
export const OBJECT_OUTLINE_CORNERS_TOTAL_MAX = 300;
/** The two switches each thing has, as Reslink has them. */
export const OBJECT_SWITCHES = ['castsShadow', 'blocksPanels'] as const;
export type ObjectSwitch = (typeof OBJECT_SWITCHES)[number];

/** Every kind, from the model library's `manifest.json` (built by its `_common/web_export.py`). */
export const OBJECT_KIND_FACTS: Readonly<Record<ObjectKind, ObjectKindFacts>> = {
  ...ROOF_KINDS,
  ...ROUND_KINDS,
};
export type ObjectKind = keyof typeof ROOF_KINDS | keyof typeof ROUND_KINDS;
/** Every kind, in the + list's order: the roof's, then near the roof, then the ground's. */
export const OBJECT_KINDS = Object.keys(OBJECT_KIND_FACTS) as readonly ObjectKind[];

/** The models round in plan: a tree's crown, a round tank, a pole, a vent, a well. */
const ROUND_IN_PLAN: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'tree',
  'palm',
  'bush',
  'electric_pole',
  'street_light',
  'water_tower',
  'wind_turbine',
  'well',
  'borewell',
  'pond',
  'water_tank',
  'dish',
  'turbo_vent',
  'vent_pipe',
  'lightning_arrester',
  'flag_pole',
]);

/**
 * A kind lies as a circle in the flat top view (owner 2026-12-05, as Reslink draws a
 * tree): a plain round, or a model round in plan. A circle looks the same at every turn, so a thing
 * of such a kind has no turn to set.
 */
export const objectRoundInPlan = (kind: ObjectKind): boolean =>
  OBJECT_KIND_FACTS[kind].form === 'round' || ROUND_IN_PLAN.has(kind);

/** A switch with who set it; absent on a thing, the kind's own value holds. */
export interface SetSwitch {
  readonly on: boolean;
  readonly setBy: ValueSetter;
}

/** One thing on or round the roof, as the design document keeps it. */
export interface SiteObject {
  /** Made by the studio when the thing is placed; names it inside its design, never a record. */
  readonly id: string;
  /** Its kind, a stored name: one this studio does not know reads as a plain box (`objectKindOf`). */
  readonly kind: string;
  /** The centre of its base, in metres east and north of the pin. */
  readonly at: GroundPoint;
  /** Its turn clockwise from north, in degrees. */
  readonly turnDeg: number;
  /**
   * The roof it stands on, by id: it stands on that roof's top and rides with it — a move, a new
   * height or a delete. Absent, or naming no roof of the design, it stands on the ground.
   */
  readonly on?: string;
  /** Its size, each with who set it and its tier (never shown in the studio). */
  readonly width: SetMetres;
  readonly depth: SetMetres;
  readonly height: SetMetres;
  /** The gap panels keep round it; absent, the kind's. */
  readonly keepClear?: SetMetres;
  /** Absent, the kind's; a person's off is kept with who set it. */
  readonly castsShadow?: SetSwitch;
  readonly blocksPanels?: SetSwitch;
  /** A neighbour's outline from the scan; absent, its width and depth make a box. */
  readonly outline?: readonly GroundPoint[];
  /** A person locked it: it is not moved, resized or turned on the map. Absent, it is free. */
  readonly locked?: boolean;
  /** Its shape in plan as a person set it; absent, its kind's own. */
  readonly shape?: ObjectShape;
  /**
   * The finder's key when it came from the scan: such a thing keeps the scan's own shade, and its
   * model is for seeing, naming and the keep-clear gap, so nothing is counted twice — save a crown,
   * which casts from its model where the scan is cut (`castsFromModel`).
   */
  readonly found?: string;
}

const KNOWN = new Set<string>(OBJECT_KINDS);

/** A stored kind as this studio reads it: one it does not know is a plain box. */
export function objectKindOf(stored: string): ObjectKind {
  return KNOWN.has(stored) ? (stored as ObjectKind) : 'other_box';
}

/**
 * Whether a thing casts from its own model: every hand-added one, and a found crown — a tree, a
 * palm, a bush — whose leaves let the sun through as the scan's solid top cannot. The scan's shade
 * is cut where a found crown stands, so nothing is counted twice.
 */
export function castsFromModel(object: Pick<SiteObject, 'kind' | 'shape' | 'found'>): boolean {
  return (
    object.found === undefined || objectFactsOf(object).shade.some((box) => box.round === true)
  );
}

/** The facts of a thing's kind. */
export function objectFactsOf(object: Pick<SiteObject, 'kind' | 'shape'>): ObjectKindFacts {
  const kind = objectKindOf(object.kind);
  const facts = OBJECT_KIND_FACTS[kind];
  if (object.shape === undefined || object.shape === objectKindShape(kind)) return facts;
  // A shape other than its kind's (the POC's Shape): a plain block of that shape, its model aside.
  const form = object.shape === 'round' ? 'round' : 'box';
  return { ...facts, form, model: null, cost: null, shade: PLAIN_SHADE };
}

/** A kind's own shape in plan. */
export const objectKindShape = (kind: ObjectKind): ObjectShape =>
  objectRoundInPlan(kind) ? 'round' : 'box';

/** How much longer a round kind's own one side may be than the other and still be one width: ours. */
const ONE_WIDTH_SHARE = 1.2;

/**
 * A round thing's depth for each metre of its width: one number is its width across, and its depth
 * follows in its model's own proportion. `null` where its two sides are its own: a box, or a kind
 * round in plan whose own size is long one way (a pond, a street light, a pole with its wire).
 */
export function objectDepthShare(object: Pick<SiteObject, 'kind' | 'shape'>): number | null {
  const { form, size } = objectFactsOf(object);
  if (form === 'round') return 1;
  if (objectShapeOf(object) !== 'round') return null;
  const [short, long] = [Math.min(size.width, size.depth), Math.max(size.width, size.depth)];
  return long <= short * ONE_WIDTH_SHARE ? size.depth / size.width : null;
}

/** A thing's shape in plan: a person's, else its kind's. */
export const objectShapeOf = (object: Pick<SiteObject, 'kind' | 'shape'>): ObjectShape =>
  object.shape ?? objectKindShape(objectKindOf(object.kind));

/**
 * A thing a person may turn: not round in plan (a circle looks the same at any turn), and no
 * neighbour's outline (the scan sets it).
 */
export const objectTurnable = (object: SiteObject): boolean =>
  objectShapeOf(object) !== 'round' && object.outline === undefined;

/** A switch as it stands: a person's or the system's value, else the kind's. */
export function objectSwitchOf(object: SiteObject, name: ObjectSwitch): boolean {
  return object[name]?.on ?? objectFactsOf(object)[name];
}

/** The keep-clear gap as it stands. */
export function objectKeepClearOf(object: SiteObject): number {
  return object.keepClear?.metres ?? objectFactsOf(object).keepClearM;
}

/** A switch a person turned off, with who turned it off. No step shows it yet. */
export interface ObjectTurnedOff {
  readonly id: string;
  readonly kind: ObjectKind;
  readonly switch: ObjectSwitch;
}

/** Every switch a person turned off against its kind: "2 things changed by a person". */
export function objectsTurnedOff(objects: readonly SiteObject[]): readonly ObjectTurnedOff[] {
  const off: ObjectTurnedOff[] = [];
  for (const object of objects) {
    for (const name of OBJECT_SWITCHES) {
      const set = object[name];
      if (set?.setBy === 'person' && !set.on && objectFactsOf(object)[name]) {
        off.push({ id: object.id, kind: objectKindOf(object.kind), switch: name });
      }
    }
  }
  return off;
}

/** The tier a size takes from where it came: the scan's is `derived`, the kind's `assumed`. */
export function objectSizeTier(from: 'scan' | 'kind' | 'person'): ProvenanceTier {
  return from === 'scan' ? 'derived' : from === 'kind' ? 'assumed' : 'estimated';
}

/** The kinds of one tab of the + list, in the list's order; a stair or lift room is the Roof step's. */
export function objectKindsOn(tab: ObjectTab): readonly ObjectKind[] {
  return OBJECT_KINDS.filter((kind) => OBJECT_KIND_FACTS[kind].tab === tab);
}

/**
 * Kinds with types (owner 2026-12-05: "we will ask user to select when user select
 * water tank"). The + list shows one tile for them, and picking it asks which type; the picked
 * thing's sheet switches between them (`objectTyped`). A water tank stands flat on the roof, on a
 * steel stand or on a concrete base.
 */
const TYPES: readonly (readonly ObjectKind[])[] = [
  ['water_tank', 'water_tank_stand', 'water_tank_rcc'],
];

/** The types a kind is one of, the + list's tile first; `null` for a kind with no types. */
export function objectTypesOf(kind: ObjectKind): readonly ObjectKind[] | null {
  return TYPES.find((types) => types.includes(kind)) ?? null;
}

/** The + list's tile for a kind: the first of its types, or the kind itself. */
export const objectTileOf = (kind: ObjectKind): ObjectKind => objectTypesOf(kind)?.[0] ?? kind;

/** Whether a kind is a water tank, whichever of its types. */
export const isWaterTank = (kind: ObjectKind): boolean => objectTileOf(kind) === 'water_tank';

/**
 * The + list's tiles on one tab: a kind with types once, as its first; the tiles placed last first
 * (`ObjectsStepState.recent` keeps tiles, `objectTileOf`).
 */
export function objectKindsListed(
  tab: ObjectTab,
  recent: readonly ObjectKind[],
): readonly ObjectKind[] {
  const tiles = objectKindsOn(tab).filter((kind) => objectTileOf(kind) === kind);
  const first = recent.filter((kind) => tiles.includes(kind));
  return [...first, ...tiles.filter((kind) => !first.includes(kind))];
}

/**
 * The type a found thing most likely is, by its height from the scan: the one whose model stands
 * nearest that height (a tank 3 m tall is on a stand).
 */
export function objectTypeByHeight(kind: ObjectKind, heightM: number): ObjectKind {
  const types = objectTypesOf(kind);
  if (types === null) return kind;
  const off = (each: ObjectKind) => Math.abs(OBJECT_KIND_FACTS[each].size.height - heightM);
  return types.reduce((best, each) => (off(each) < off(best) ? each : best));
}

const centimetre = (metres: number) => Math.round(metres * 100) / 100;
const sizeToCentimetre = (size: SetMetres): SetMetres => ({
  ...size,
  metres: Math.max(OBJECT_SIZE_MIN_M, centimetre(size.metres)),
});

/** A thing as the wire keeps it: its place and sizes to the centimetre, its lists plain arrays. */
export function objectToCentimetre(object: SiteObject): SiteObject {
  const { outline, keepClear, ...rest } = object;
  return {
    ...rest,
    at: savedPoint(object.at),
    width: sizeToCentimetre(object.width),
    depth: sizeToCentimetre(object.depth),
    height: sizeToCentimetre(object.height),
    ...(keepClear === undefined
      ? {}
      : { keepClear: { ...keepClear, metres: centimetre(keepClear.metres) } }),
    ...(outline === undefined ? {} : { outline: outline.map(savedPoint) }),
  };
}

/** A thing the finder found in the site data (`objects-found.ts`, on the studio kernel). */
export interface FoundObject {
  /** The finder's key: its kind and its place to half a metre, the same on every read of the same data. */
  readonly key: string;
  readonly kind: ObjectKind;
  readonly at: GroundPoint;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** Where its base stands, above the datum. */
  readonly footM: number;
  /** A neighbour's outline; `null` for every other thing. */
  readonly outline: readonly GroundPoint[] | null;
  /** The roof it stands on, by id; `null` off every roof. */
  readonly roof: string | null;
  readonly sure: boolean;
}

/** How the Found note counts a kind: as a tree, a neighbour, a tank, or another thing. */
export type ObjectFoundGroup = 'trees' | 'neighbours' | 'tanks' | 'others';

const FOUND_GROUPS: Partial<Readonly<Record<ObjectKind, ObjectFoundGroup>>> = {
  tree: 'trees',
  palm: 'trees',
  bush: 'trees',
  neighbour: 'neighbours',
  water_tank: 'tanks',
  water_tank_stand: 'tanks',
  water_tank_rcc: 'tanks',
  solar_heater: 'tanks',
};

/** The group the Found note counts a kind in. */
export function objectFoundGroup(kind: ObjectKind): ObjectFoundGroup {
  return FOUND_GROUPS[kind] ?? 'others';
}
