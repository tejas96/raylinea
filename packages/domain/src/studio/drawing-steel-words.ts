import type { RoofMaterial, RoofShape } from './roof-material';
import type { UtmZone } from './site-utm';

/** What the sheets of the steel say: the weights for the engineer, and the points for the surveyor. */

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
    readonly span: (leastM: number, mostM: number) => string;
  };
  readonly legend: Readonly<Record<'corner' | 'end' | 'endBare' | 'post', string>>;
  readonly posts: {
    readonly title: (tables: string, posts: number) => string;
    readonly noScale: string;
    /** To the millimetre: many equal lengths add up to the whole. */
    readonly exact: (metres: number) => string;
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

export interface SteelWords {
  readonly loads: LoadsWords;
  readonly setting: SettingWords;
}
