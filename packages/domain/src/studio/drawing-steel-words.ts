import type { ProvenanceTier } from '../format/qualified';
import type { JointsWords } from './drawing-joints-words';
import type { LegsWords } from './drawing-legs-words';
import type { CutsWords, HolesWords } from './drawing-shop-words';
import type { StepsWords } from './drawing-steps-words';
import type { RoofMaterial, RoofShape } from './roof-material';
import type { UtmZone } from './site-utm';
import type { SteelPartName } from './steel-parts';

/**
 * What the sheets of the steel say: the weights for the engineer, the points for the surveyor, the parts of a
 * table, and the house where it is cut.
 */

/** What a table stands on: its legs, the posts of a ground site, or the feet on a sloped roof. */
export type StandsOn = 'leg' | 'post' | 'foot';

/** What presses on the roof: a block, a leg's share of a joined one, a base plate, or a foot of its own kind. */
export type Presses = 'block' | 'share' | 'plate' | 'foot';

export type TableHead = 'table' | 'panels' | 'steel' | 'blocks' | 'walks' | 'weights' | 'all';

/** What an engineer writes on the sheet by hand; `slab`: what carries it all, the roof or the ground. */
export const ENGINEER_FILLS = [
  'pressure',
  'lift',
  'holds',
  'slab',
  'quake',
  'result',
  'signed',
] as const;
export type EngineerFills = (typeof ENGINEER_FILLS)[number];

export interface LoadsWords {
  readonly each: (on: StandsOn) => string;
  /** Too many legs for a number each: the plan has the heaviest of each table. */
  readonly heaviest: (on: StandsOn) => string;
  /** Too many tables for that. */
  readonly tooMany: string;
  /** What the numbers count. */
  readonly counts: (walks: boolean) => string;
  /** The least and the most of one block; `all`: under each of them. */
  readonly blocksCome: (leastKg: number, mostKg: number, all: boolean) => string;
  readonly beside: (on: StandsOn) => string;
  readonly only: string;
  readonly kg: (kg: number) => string;
  readonly tables: {
    readonly title: string;
    readonly heads: Readonly<Record<TableHead, string>>;
    readonly perM2: string;
    /** A sum that lacks a part. */
    readonly over: (sum: string) => string;
    readonly least: (on: StandsOn) => string;
    readonly most: (on: StandsOn) => string;
    /** Its steel is not made, or an engineer draws it. */
    readonly noSteel: string;
    readonly byEngineer: string;
    /** The title where the list has no room beside the plan. */
    readonly next: string;
  };
  readonly roofs: {
    readonly title: string;
    readonly heads: Readonly<Record<'roof' | 'area' | 'weight', string>>;
    /** The heaviest of its feet. */
    readonly heaviest: string;
    /** Kilos on each square metre, with their unit. */
    readonly onEach: (kgM2: string) => string;
  };
  readonly under: {
    readonly title: string;
    /** `size`: the sides or the area it stands on. */
    readonly takes: (of: Presses, kg: number, size: string | null) => string;
    readonly presses: (kgM2: number) => string;
    readonly size: (longM: number, wideM: number) => string;
    readonly area: (squareMetres: number) => string;
  };
  readonly fill: Readonly<Record<'title' | 'ground' | EngineerFills, string>>;
  readonly place: Readonly<Record<'title' | 'height', string>>;
  readonly roof: Readonly<Record<'title' | 'kind' | 'thick' | 'age' | 'ask', string>> & {
    readonly is: (shape: RoofShape, material: RoofMaterial, name: string | null) => string;
    readonly slab: (mm: number) => string;
    readonly unchecked: (fact: string) => string;
  };
  readonly materials: Readonly<
    Record<
      'title' | 'steel' | 'aluminium' | 'sections' | 'zinc' | 'block' | 'bolts' | 'panel',
      string
    >
  > & {
    readonly um: (um: number) => string;
    readonly concrete: (grade: string, kg: string) => string;
  };
  readonly notes: Readonly<
    Record<'nothingElse' | 'lift' | 'walks' | 'perM2' | 'perM2Roof' | 'engineer' | 'change', string>
  > & {
    readonly noPanelKg: (tables: string) => string;
    readonly weights: (tables: string) => string;
    readonly noWeights: (tables: string) => string;
    readonly noSteel: (tables: string) => string;
    readonly byEngineer: (tables: string) => string;
    /** The walkways that no leg carries. */
    readonly apart: (kg: number) => string;
  };
}

export interface SettingWords {
  /** Where the points come from: the map, or the design alone. */
  readonly under: (map: boolean) => string;
  /** Under the name of a sheet that shows one part of the field. */
  readonly part: string;
  readonly points: {
    readonly title: string;
    /** The title where the list has no room beside the plan. */
    readonly next: string;
    readonly name: string;
    readonly east: string;
    readonly north: string;
    /** From the corner A, where the site has no place on the map. */
    readonly right: string;
    readonly up: string;
    readonly metres: (metres: number) => string;
  };
  readonly site: Readonly<
    Record<
      | 'title'
      | 'system'
      | 'fromA'
      | 'field'
      | 'tables'
      | 'panels'
      | 'across'
      | 'rowToRow'
      | 'tableToTable',
      string
    >
  > & {
    readonly utm: (zone: UtmZone) => string;
  };
  readonly legend: Readonly<Record<'corner' | 'end' | 'endBare' | 'post', string>>;
  readonly posts: {
    readonly title: (tables: string, posts: number) => string;
    readonly noScale: string;
    readonly section: (names: string) => string;
    readonly near: (mm: number) => string;
    readonly string: string;
    /** What is under them: blocks or base plates of these sizes, joined blocks, or the soil. */
    readonly foot: (of: Presses, sizes: string) => string;
    readonly others: (tables: string) => string;
  };
  readonly notes: Readonly<
    Record<
      'map' | 'design' | 'pegs' | 'diagonals' | 'noPin' | 'tool' | 'noSteel' | 'highVoltage',
      string
    >
  > & {
    readonly bare: (tables: string) => string;
    readonly corners: (metres: number) => string;
    /** How much more a length between two points of the list reads than on the ground, as a share of it. */
    readonly grid: (more: number) => string;
  };
}

/** Each table from above, from before it and from its side, with what it is made of. */
export interface GaWords {
  /** By the tables that are alike. */
  readonly top: (tables: string) => string;
  /** The steel lies under the panels, and is drawn all the same. */
  readonly through: string;
  readonly front: string;
  /** On a sloped roof a person looks along it, not level. */
  readonly along: string;
  readonly side: string;
  readonly solid: string;
  /** `end`: only the right end of a long table is there. */
  readonly solidUnder: (end: boolean) => string;
  readonly members: Readonly<
    Record<'title' | 'number' | 'part' | 'size' | 'many' | 'byEngineer', string>
  > & {
    readonly name: (part: SteelPartName) => string;
    readonly block: (longMm: number, wideMm: number, highMm: number) => string;
  };
  readonly table: {
    /** `frames`: the tables of one pergola stand on one. */
    readonly title: (tables: number, frames: number) => string;
    readonly heads: Readonly<
      Record<'tables' | 'panels' | 'legs' | 'tilt' | 'low' | 'high' | 'roof', string>
    >;
    /** The roofs that they stand on, where these are too many for a name each. */
    readonly roofs: (many: number) => string;
  };
  readonly notes: Readonly<
    Record<
      'exact' | 'edges' | 'legs' | 'square' | 'bolts' | 'estimate' | 'beam' | 'shared' | 'falls',
      string
    >
  > & {
    /** Supports drawn on one line stand up to this far apart. */
    readonly offLine: (length: string) => string;
    readonly noSteel: (tables: string) => string;
    readonly byEngineer: (tables: string) => string;
  };
}

/** The house and its tables where they are cut. */
export interface SectionWords {
  readonly title: string;
  /** From the way at the left to the way at the right, looking the third way, in degrees from north. */
  readonly under: (fromDeg: number, toDeg: number, lookDeg: number) => string;
  /** The letter at both ends of the cut on the plan. */
  readonly letter: string;
  readonly inside: string;
  readonly rows: {
    readonly title: string;
    /** `june`: the lowest noon sun is June's, south of the equator. */
    readonly sun: (degrees: number, june: boolean) => string;
  };
  readonly heights: Readonly<Record<'title' | 'wall', string>> & {
    /** A height, and who knows it. */
    readonly from: (height: string, from: ProvenanceTier) => string;
    /** A sloped roof is as high as its low edge. */
    readonly eave: (roof: string) => string;
    readonly slab: (roof: string) => string;
  };
  readonly facts: Readonly<Record<'title' | 'tables' | 'tilt' | 'gap', string>> & {
    readonly noon: (june: boolean) => string;
    /** `noon`: the sun's height at noon says it; else it is one that shines straight on the rows. */
    readonly limit: (noon: boolean) => string;
    readonly over: (degrees: number) => string;
  };
  readonly legend: Readonly<Record<'cut' | 'behind' | 'panel' | 'la' | 'before', string>>;
  readonly notes: Readonly<
    Record<
      | 'cut'
      | 'broken'
      | 'slab'
      | 'site'
      | 'level'
      | 'turned'
      | 'aside'
      | 'noPin'
      | 'noSteel'
      | 'someNumbers',
      string
    >
  > & {
    /** The roofs whose height nobody measured. */
    readonly guess: (names: string) => string;
    readonly shade: (june: boolean) => string;
    /** A floor that falls one in so many to its drain. */
    readonly fall: (roof: string, oneIn: number) => string;
    readonly byEngineer: (tables: string) => string;
  };
}

export interface SteelWords {
  /** In metres to the millimetre: many equal lengths add up to the whole. */
  readonly exact: (metres: number) => string;
  readonly span: (least: string, most: string) => string;
  readonly loads: LoadsWords;
  readonly setting: SettingWords;
  readonly ga: GaWords;
  readonly section: SectionWords;
  readonly cuts: CutsWords;
  readonly holes: HolesWords;
  readonly joints: JointsWords;
  readonly legs: LegsWords;
  readonly steps: StepsWords;
}
