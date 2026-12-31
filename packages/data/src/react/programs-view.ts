import type { ProgramNumber, ProgramSheet } from '@raylinea/domain';

/** A model of the design with the numbers that none of its datasheets has: what is typed, and what is not yet. */
export type ProgramModelAsked = Pick<ProgramSheet, 'id' | 'brand' | 'model' | 'asks'>;

/** What the design has for PVsyst, and what PVsyst still wants to know of its panels and inverters. */
export interface PvsystShown {
  /** A panel is placed: with none there is nothing to count. */
  readonly hasPanel: boolean;
  readonly models: readonly ProgramModelAsked[];
  /** How many numbers are still to type. */
  readonly missing: number;
  /** This person may type them; another one reads which they are. */
  readonly canType: boolean;
}

/** The page of the files for other programs: which of them the design has something for. That of its drawings it always has. */
export interface ProgramsShown {
  readonly at: 'programs';
  /** `numbers`: the page behind it, where a person types what PVsyst wants. */
  readonly page: 'files' | 'numbers';
  /** Anything stands in its 3D. */
  readonly model: boolean;
  /** `no_bars`: its steel is brackets and clamps alone. */
  readonly steel: 'bars' | 'no_bars' | 'none';
  readonly pvsyst: PvsystShown;
}

/** The moves of the page, with those of the page behind it. */
export interface ProgramsMoves {
  /** Opens the page of the files for other programs, or goes back to it from its numbers. */
  readonly toPrograms: () => void;
  readonly toNumbers: () => void;
  /** Keeps a number of a model as the maker's paper has it; `null` takes it away. */
  readonly typeNumber: (
    model: Pick<ProgramModelAsked, 'brand' | 'model'>,
    fact: ProgramNumber,
    value: number | null,
  ) => void;
  /** What a person means who types a number: a fall with no minus sign has one. */
  readonly numberMeant: (fact: ProgramNumber, typed: number) => number;
}
