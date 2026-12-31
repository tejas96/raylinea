import type { LegEnd } from './steel';
import type { PurlinSides, SteelBuildDoes, SteelBuildStep, SteelBuildTight } from './steel-build';
import type { SteelBarKind, SteelPartName } from './steel-parts';

/** What the assembly steps say: each step of a table, its parts, what a person does, and what to bring. */

/** The steps of a table on paper: how its steel is built, then its earth and a last look. */
export type CrewStep = SteelBuildStep | 'earth' | 'check';

/** What a list of the tables counts, in the order that they are built. */
export type StepsHead =
  | 'table'
  | 'legs'
  | 'rafters'
  | 'purlins'
  | 'rails'
  | 'feet'
  | 'braces'
  | 'mid'
  | 'end';

/** A sentence of a step that takes no number. */
export type StepSaid =
  | 'places'
  | 'weights'
  | 'noWeights'
  | 'welded'
  | 'join'
  | 'persons'
  | 'frames'
  | 'pit'
  | 'paint'
  | 'diagonals'
  | 'mark'
  | 'photo';

export interface StepsWords {
  readonly title: string;
  readonly under: (tables: string) => string;
  /** A step by what is done in it: the beams of a pergola go up in the step of the rafters. */
  readonly step: (step: CrewStep, does: readonly SteelBuildDoes[]) => string;
  readonly says: Readonly<Record<StepSaid, string>> & {
    /** So many pieces of one mark, each so long. */
    readonly piece: (n: number, mark: string, mm: number) => string;
    readonly pieces: (n: number, mark: string) => string;
    readonly at: (end: LegEnd, pieces: string) => string;
    /** So many of a part, with its size; one bought by the metre by its metres. */
    readonly part: (part: SteelPartName, n: number, size: string | null) => string;
    readonly metres: (part: SteelPartName, metres: number) => string;
    readonly bolts: (n: number, name: string, nm: number | null) => string;
    readonly nuts: (n: number, d: number, nm: number | null) => string;
    readonly anchors: (n: number, name: string, nm: number | null) => string;
    readonly panels: (n: number) => string;
    readonly gap: (mm: number) => string;
    readonly cure: (days: number) => string;
    /** The bars that hold each block to the slab. */
    readonly tied: (bars: number, mm: number, deepMm: number) => string;
    readonly does: (does: SteelBuildDoes) => string;
    readonly legs: (cast: boolean, legs: number) => string;
    /** `null`: a closed tube has no open side. */
    readonly sides: (sides: PurlinSides) => string | null;
    readonly edges: (low: number, high: number) => string;
    readonly tilt: (degrees: number) => string;
  };
  readonly each: { readonly title: string; readonly heads: Readonly<Record<StepsHead, string>> };
  /** The list of the bars of some tables that are alike, by their marks. */
  readonly bars: Readonly<Record<'mark' | 'part' | 'mm' | 'nos', string>> & {
    readonly title: (tables: string) => string;
    readonly of: (part: SteelBarKind, end: LegEnd | null) => string;
  };
  readonly bolts: {
    readonly title: string;
    /** A bolt by its size and grade, and what it holds. */
    readonly at: (bolt: string, joint: SteelBuildTight) => string;
    readonly nm: (nm: number | null) => string;
  };
  readonly bring: {
    readonly title: string;
    /** The wrench for these bolts. */
    readonly wrench: (sizes: string) => string;
    readonly drill: string;
    readonly level: string;
    readonly paint: string;
    /** On a frame that takes no zinc. */
    readonly marker: string;
  };
  readonly notes: Readonly<Record<'helmet' | 'wind' | 'power' | 'kit' | 'small', string>> & {
    readonly same: (tables: string) => string;
    readonly others: (tables: string) => string;
    /** Built in other steps. */
    readonly apart: (tables: string) => string;
    readonly end: string;
    readonly byEngineer: (tables: string) => string;
  };
}
