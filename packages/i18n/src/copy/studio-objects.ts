import type { TranslatedText } from '@raylinea/contracts';
import type { ObjectKind, ObjectShape, ObjectTab } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { nameInLine } from './in-line';
import { listOf } from './list-of';

type T = Translator['t'];

/**
 * The Objects step: its tools, the + list, the foot's notes, the picked thing's bar
 * and sheet, and each kind's name.
 */
const OBJECTS = {
  add: /*i18n*/ { id: 'Add an object' },
  list: /*i18n*/ { id: 'Objects' },
  listCount: /*i18n*/ { id: '{count, plural, one {# object} other {# objects}}' },
  listEmpty: /*i18n*/ { id: 'No objects yet. Add one with +.' },
  tabRoof: /*i18n*/ { id: 'On the roof' },
  tabNear: /*i18n*/ { id: 'Near the roof' },
  tabGround: /*i18n*/ { id: 'Ground' },
  found: /*i18n*/ { id: 'Found {things} that can shade your roof.' },
  trees: /*i18n*/ { id: '{count, plural, one {# tree} other {# trees}}' },
  neighbours: /*i18n*/ { id: '{count, plural, one {# neighbour} other {# neighbours}}' },
  tanks: /*i18n*/ { id: '{count, plural, one {# tank} other {# tanks}}' },
  others: /*i18n*/ { id: '{count, plural, one {# other thing} other {# other things}}' },
  addAll: /*i18n*/ { id: 'Add all' },
  checkOne: /*i18n*/ { id: 'Check one by one' },
  checking: /*i18n*/ { id: '{at} of {of} · {kind}, about {height} tall. {why}' },
  checkWhy: /*i18n*/ { id: 'Check its kind and size.' },
  sureWhy: /*i18n*/ { id: 'Looks right.' },
  keep: /*i18n*/ { id: 'Keep' },
  remove: /*i18n*/ { id: 'Remove' },
  changeKind: /*i18n*/ { id: 'Change kind' },
  roofPart: /*i18n*/ { id: 'A {kind} is part of the roof. Change it in the Roof step.' },
  toRoof: /*i18n*/ { id: 'Go to Roof' },
  nothing: /*i18n*/ { id: 'Nothing found that shades your roof.' },
  noData: /*i18n*/ {
    id: 'This place has no height data, so nothing can be found. Add things with +.',
  },
  /** The finder sees only what stands up: a line on its own, after what it found. */
  flat: /*i18n*/ { id: 'Flat things are not seen.' },
  placing: /*i18n*/ { id: 'Tap where the {kind} stands' },
  placeKind: /*i18n*/ { id: 'Place the {kind}' },
  addBuilding: /*i18n*/ { id: 'Add this building · {height}' },
  bump: /*i18n*/ { id: 'This looks like a {kind}: {width} wide, {height} tall.' },
  bumpOther: /*i18n*/ { id: 'Something raised stands here: {width} wide, {height} tall.' },
  anotherKind: /*i18n*/ { id: 'Another kind' },
  standsOn: /*i18n*/ { id: 'Stands on' },
  back: /*i18n*/ { id: 'Back' },
  addOne: /*i18n*/ { id: 'Add' },
  gapTitle: /*i18n*/ { id: 'Gap to the side' },
  gapEdit: /*i18n*/ { id: 'Change the gap to this side, now {length}' },
  gapClose: /*i18n*/ { id: 'Close, and keep the old gap' },
  overRoof: /*i18n*/ { id: 'Bigger than its roof.' },
  gapPastRoof: /*i18n*/ { id: 'The roof ends before that. The most here is {length}.' },
  gapNoRoof: /*i18n*/ { id: 'The roof ends before that.' },
  full: /*i18n*/ { id: 'This design is full. Remove a thing to add another.' },
  designFull: /*i18n*/ {
    id: 'This design is full. Put the rest in a second design on this lead.',
  },
  size: /*i18n*/ { id: 'Size' },
  settings: /*i18n*/ { id: 'Settings' },
  lock: /*i18n*/ { id: 'Lock' },
  shape: /*i18n*/ { id: 'Shape' },
  shapeBox: /*i18n*/ { id: 'Rectangle' },
  shapeRound: /*i18n*/ { id: 'Round' },
  hide: /*i18n*/ { id: 'Hide objects' },
  lengths: /*i18n*/ { id: 'Lengths' },
  standsRoof: /*i18n*/ { id: 'On the roof · base {base} · top {top}' },
  standsGround: /*i18n*/ { id: 'On the ground · top {top}' },
  makeRoof: /*i18n*/ { id: 'Make it a roof' },
  makeRoofWhy: /*i18n*/ {
    id: 'Its outline becomes a roof in the Roof step, where you set its height. An engineer checks it can carry panels.',
  },
  copy: /*i18n*/ { id: 'Copy' },
  rows: /*i18n*/ { id: 'Rows' },
  mirror: /*i18n*/ { id: 'Mirror' },
  bestSpot: /*i18n*/ { id: 'Best spot' },
  delete: /*i18n*/ { id: 'Delete' },
  width: /*i18n*/ { id: 'Width' },
  depth: /*i18n*/ { id: 'Depth' },
  height: /*i18n*/ { id: 'Height' },
  keepClear: /*i18n*/ { id: 'Keep clear' },
  castsShadow: /*i18n*/ { id: 'Casts shadow' },
  blocksPanels: /*i18n*/ { id: 'Blocks panels' },
  done: /*i18n*/ { id: 'Done' },
  close: /*i18n*/ { id: 'Close' },
  sunShare: /*i18n*/ { id: 'Takes {share} of the roof’s sun' },
  sunGained: /*i18n*/ { id: 'Casts no shadow: the roof gets {share} more sun' },
  turnQuarter: /*i18n*/ { id: 'Turn 90°' },
  mirrorTap: /*i18n*/ { id: 'Tap a roof side or its middle line' },
  mirrorOffRoof: /*i18n*/ { id: 'Its mirror would stand off the roof. Tap another line.' },
  mirrorOnRoof: /*i18n*/ { id: 'Its mirror would stand on a roof. Tap another line.' },
  sizeWideTall: /*i18n*/ { id: '{width} wide · {height} tall' },
  sizeWideTallAt: /*i18n*/ { id: '{where} · {width} wide · {height} tall' },
  place: /*i18n*/ { id: 'Place' },
  moveHere: /*i18n*/ { id: 'Move it here' },
  bestNone: /*i18n*/ { id: 'It already stands where it shades the roof least.' },
  across: /*i18n*/ { id: 'Across' },
  down: /*i18n*/ { id: 'Down' },
  gap: /*i18n*/ { id: 'Gap' },
  rowsPlace: /*i18n*/ { id: '{count, plural, one {Place # copy} other {Place # copies}}' },
} as const;

const TABS = {
  roof: OBJECTS.tabRoof,
  near: OBJECTS.tabNear,
  ground: OBJECTS.tabGround,
} as const satisfies Record<ObjectTab, unknown>;

const KINDS = {
  water_tank: /*i18n*/ { id: 'Water tank' },
  water_tank_stand: /*i18n*/ { id: 'Tank on a stand' },
  water_tank_rcc: /*i18n*/ { id: 'Concrete tank' },
  solar_heater: /*i18n*/ { id: 'Solar water heater' },
  ac_unit: /*i18n*/ { id: 'AC unit' },
  hvac: /*i18n*/ { id: 'HVAC unit' },
  dish: /*i18n*/ { id: 'Dish' },
  chimney: /*i18n*/ { id: 'Chimney' },
  skylight: /*i18n*/ { id: 'Skylight' },
  turbo_vent: /*i18n*/ { id: 'Roof vent' },
  vent_pipe: /*i18n*/ { id: 'Vent pipe' },
  roof_hatch: /*i18n*/ { id: 'Roof hatch' },
  mobile_tower: /*i18n*/ { id: 'Mobile tower' },
  column_stub: /*i18n*/ { id: 'Column stub' },
  lightning_arrester: /*i18n*/ { id: 'Lightning arrestor (LA)' },
  old_panels: /*i18n*/ { id: 'Old solar panels' },
  tin_shed: /*i18n*/ { id: 'Tin shed' },
  flag_pole: /*i18n*/ { id: 'Flag pole' },
  hoarding: /*i18n*/ { id: 'Hoarding' },
  railing: /*i18n*/ { id: 'Railing' },
  clothesline: /*i18n*/ { id: 'Clothesline' },
  roof_garden: /*i18n*/ { id: 'Roof garden' },
  service_run: /*i18n*/ { id: 'Pipes and cables' },
  stair_room: /*i18n*/ { id: 'Stair room' },
  lift_room: /*i18n*/ { id: 'Lift room' },
  other_box: /*i18n*/ { id: 'Other, a box' },
  other_round: /*i18n*/ { id: 'Other, a round' },
  tree: /*i18n*/ { id: 'Tree' },
  palm: /*i18n*/ { id: 'Palm' },
  neighbour: /*i18n*/ { id: 'Neighbour' },
  electric_pole: /*i18n*/ { id: 'Electric pole' },
  street_light: /*i18n*/ { id: 'Street light' },
  temple: /*i18n*/ { id: 'Temple' },
  water_tower: /*i18n*/ { id: 'Water tower' },
  boundary_wall: /*i18n*/ { id: 'Boundary wall' },
  wind_turbine: /*i18n*/ { id: 'Wind turbine' },
  bush: /*i18n*/ { id: 'Bush' },
  transmission_tower: /*i18n*/ { id: 'Power line tower' },
  transformer: /*i18n*/ { id: 'Transformer' },
  fence: /*i18n*/ { id: 'Fence' },
  farm_shed: /*i18n*/ { id: 'Farm shed' },
  well: /*i18n*/ { id: 'Well' },
  borewell: /*i18n*/ { id: 'Borewell' },
  pond: /*i18n*/ { id: 'Pond' },
  canal: /*i18n*/ { id: 'Canal' },
  site_road: /*i18n*/ { id: 'Road' },
  rocks: /*i18n*/ { id: 'Rocks' },
  terrain_slope: /*i18n*/ { id: 'Slope' },
} as const satisfies Record<ObjectKind, unknown>;

/** Where each type of a kind with types stands (`object-types.ts`): a water tank's three. */
const TYPES = {
  water_tank: /*i18n*/ { id: 'Roof' },
  water_tank_stand: /*i18n*/ { id: 'Steel stand' },
  water_tank_rcc: /*i18n*/ { id: 'Concrete base' },
} as const satisfies Partial<Record<ObjectKind, unknown>>;

/** How the Found note counts what it found. */
export interface FoundCounts {
  readonly trees: number;
  readonly neighbours: number;
  readonly tanks: number;
  readonly others: number;
}

/** The Objects step's words, part of the studio canvas's (`studioCanvasWords`). */
export function studioObjectsWords(t: T) {
  const list = (items: readonly TranslatedText[]) => listOf(t, items);
  const kindName = (kind: ObjectKind): TranslatedText => t(KINDS[kind]);
  /** A kind's name inside a sentence: "water tank", "AC unit". */
  const kindInLine = (kind: ObjectKind): string => nameInLine(kindName(kind));
  return {
    objectsAdd: t(OBJECTS.add),
    objectsList: t(OBJECTS.list),
    objectsCount: (count: number) => t(OBJECTS.listCount, { count }),
    objectsEmpty: t(OBJECTS.listEmpty),
    objectsTab: (tab: ObjectTab) => t(TABS[tab]),
    objectKind: kindName,
    objectsFound: ({ trees, neighbours, tanks, others }: FoundCounts) =>
      t(OBJECTS.found, {
        things: list(
          [
            trees > 0 ? t(OBJECTS.trees, { count: trees }) : null,
            neighbours > 0 ? t(OBJECTS.neighbours, { count: neighbours }) : null,
            tanks > 0 ? t(OBJECTS.tanks, { count: tanks }) : null,
            others > 0 ? t(OBJECTS.others, { count: others }) : null,
          ].filter((item): item is TranslatedText => item !== null),
        ),
      }),
    objectsAddAll: t(OBJECTS.addAll),
    objectsCheckOne: t(OBJECTS.checkOne),
    /** Check one by one: which, of how many, what it is, how tall and why it needs a look. */
    objectsChecking: (at: number, of: number, kind: ObjectKind, height: string, check: boolean) =>
      t(OBJECTS.checking, {
        at,
        of,
        kind: kindName(kind),
        height,
        why: t(check ? OBJECTS.checkWhy : OBJECTS.sureWhy),
      }),
    objectsKeep: t(OBJECTS.keep),
    objectsRemove: t(OBJECTS.remove),
    objectsChangeKind: t(OBJECTS.changeKind),
    objectsRoofPart: (kind: ObjectKind) => t(OBJECTS.roofPart, { kind: kindInLine(kind) }),
    objectsToRoof: t(OBJECTS.toRoof),
    objectsNothing: t(OBJECTS.nothing),
    objectsNoData: t(OBJECTS.noData),
    /** The finder never sees what lies flat: old solar panels. */
    objectsFlat: t(OBJECTS.flat),
    objectsPlacing: (kind: ObjectKind) => t(OBJECTS.placing, { kind: kindInLine(kind) }),
    objectsPlaceKind: (kind: ObjectKind) => t(OBJECTS.placeKind, { kind: kindInLine(kind) }),
    /** A neighbour over a scan building (frame 9): its block, at its height from the scan. */
    objectsAddBuilding: (height: string) => t(OBJECTS.addBuilding, { height }),
    /** Tap a bump (frame 8): what the scan shows raised there, and its true size. */
    objectsBump: (kind: ObjectKind, width: string, height: string) =>
      kind === 'other_box' || kind === 'other_round'
        ? t(OBJECTS.bumpOther, { width, height })
        : t(OBJECTS.bump, { kind: kindInLine(kind), width, height }),
    objectsAnotherKind: t(OBJECTS.anotherKind),
    /** A kind with types (a water tank): the + list's question and the sheet's row. */
    objectStandsOn: t(OBJECTS.standsOn),
    /** Where a type stands ("Steel stand"); a kind with no types, its name. */
    objectTypeName: (kind: ObjectKind): TranslatedText =>
      kind in TYPES ? t(TYPES[kind as keyof typeof TYPES]) : kindName(kind),
    objectsBack: t(OBJECTS.back),
    objectsAddOne: t(OBJECTS.addOne),
    objectGapTitle: t(OBJECTS.gapTitle),
    objectGapEdit: (length: string) => t(OBJECTS.gapEdit, { length }),
    objectGapClose: t(OBJECTS.gapClose),
    /** A gap the roof has no room for: nothing moves, and the most it has room for is said. */
    objectGapStop: (most: string | null) =>
      most === null ? t(OBJECTS.gapNoRoof) : t(OBJECTS.gapPastRoof, { length: most }),
    objectOverRoof: t(OBJECTS.overRoof),
    objectsFull: t(OBJECTS.full),
    /** A change refused in any step: its save would pass the size a design may have. */
    designFull: t(OBJECTS.designFull),
    objectSize: t(OBJECTS.size),
    objectSettings: t(OBJECTS.settings),
    objectLock: t(OBJECTS.lock),
    objectShape: t(OBJECTS.shape),
    objectsHide: t(OBJECTS.hide),
    objectsLengths: t(OBJECTS.lengths),
    objectStands: (onRoof: boolean, base: string, top: string): TranslatedText =>
      onRoof ? t(OBJECTS.standsRoof, { base, top }) : t(OBJECTS.standsGround, { top }),
    objectMakeRoof: t(OBJECTS.makeRoof),
    objectMakeRoofWhy: t(OBJECTS.makeRoofWhy),
    objectShapeName: (shape: ObjectShape): TranslatedText =>
      t(shape === 'round' ? OBJECTS.shapeRound : OBJECTS.shapeBox),
    objectCopy: t(OBJECTS.copy),
    objectRows: t(OBJECTS.rows),
    objectMirror: t(OBJECTS.mirror),
    objectBestSpot: t(OBJECTS.bestSpot),
    objectDelete: t(OBJECTS.delete),
    objectWidth: t(OBJECTS.width),
    objectDepth: t(OBJECTS.depth),
    objectHeight: t(OBJECTS.height),
    objectKeepClear: t(OBJECTS.keepClear),
    objectCastsShadow: t(OBJECTS.castsShadow),
    objectBlocksPanels: t(OBJECTS.blocksPanels),
    objectDone: t(OBJECTS.done),
    objectClose: t(OBJECTS.close),
    objectSunShare: (share: string) => t(OBJECTS.sunShare, { share }),
    /** The bar's turn: a quarter turn clockwise. */
    objectTurnQuarter: t(OBJECTS.turnQuarter),
    /** With Casts shadow off, what the roof gains (frame 15). */
    objectSunGained: (share: string) => t(OBJECTS.sunGained, { share }),
    objectsMirrorTap: t(OBJECTS.mirrorTap),
    /** Mirror refused a tap: its copy would not stand where the thing does. */
    objectsMirrorRefused: (offRoof: boolean): TranslatedText =>
      t(offRoof ? OBJECTS.mirrorOffRoof : OBJECTS.mirrorOnRoof),
    /** The picked thing's bar: where it stands, and what its two numbers are. */
    objectWideTall: (where: string | null, width: string, height: string) =>
      where === null
        ? t(OBJECTS.sizeWideTall, { width, height })
        : t(OBJECTS.sizeWideTallAt, { where, width, height }),
    objectsPlace: t(OBJECTS.place),
    objectsMoveHere: t(OBJECTS.moveHere),
    objectsBestNone: t(OBJECTS.bestNone),
    objectRowsAcross: t(OBJECTS.across),
    objectRowsDown: t(OBJECTS.down),
    objectRowsGap: t(OBJECTS.gap),
    objectRowsPlace: (count: number) => t(OBJECTS.rowsPlace, { count }),
  };
}
