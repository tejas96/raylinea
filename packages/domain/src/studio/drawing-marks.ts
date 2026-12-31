import type { GroundPoint } from './ground';

/**
 * A drawing of a design on an A3 sheet: one list of lines, circles and words, in millimetres from the
 * sheet's top left corner. Whatever shows a sheet reads this list, so no two ever differ.
 */

/** The drawings of a set, in the order they are bound. G: general. */
export const DRAWING_CODES = ['G-01', 'G-02', 'G-03'] as const;
export type DrawingCode = (typeof DRAWING_CODES)[number];

/** A3, lying. */
export const DRAWING_MM = { wide: 420, deep: 297 } as const;

/** How a mark looks: a sheet gives each ink its colour. */
export type DrawingInk =
  | 'ink'
  | 'soft'
  | 'thin'
  /** A length, its line and its ends. */
  | 'size'
  | 'panel'
  /** What a panel is filled with. */
  | 'glass'
  | 'floor'
  | 'thing'
  /** Too narrow to walk. */
  | 'tight'
  /** The head of a table. */
  | 'head'
  /** A rail, a lifeline, a walkway. */
  | 'guard'
  /** What a person has to see: nobody signed. */
  | 'warn'
  | 'paper';

/** What a mark is of, however it looks: a CAD file puts each on a layer of its own. */
export type DrawingPart =
  | 'frame'
  | 'title'
  | 'table'
  | 'legend'
  | 'note'
  | 'north'
  | 'scale'
  | 'roof'
  /** The inside of a wall round a roof. */
  | 'wall'
  /** Where two sides of a roof meet. */
  | 'fold'
  | 'hole'
  /** What stands on a roof or beside it. */
  | 'thing'
  | 'panel'
  | 'walkway'
  /** A rail or a lifeline. */
  | 'rail'
  /** The ground of a gap too narrow to walk. */
  | 'narrow'
  /** The place that a list measures from. */
  | 'start'
  | 'equipment'
  | 'size'
  /** The number of a table, or of a line of them. */
  | 'number'
  | 'name'
  /** How high a roof stands. */
  | 'level';

/** A place on the sheet: right from its left edge, down from its top. */
export type Spot = readonly [number, number];

export interface DrawnLine {
  readonly is: 'line';
  readonly ink: DrawingInk;
  /** How thick, in millimetres; 0: only filled. */
  readonly wide: number;
  readonly fill?: DrawingInk;
  readonly dashed?: true;
  readonly closed?: true;
  /** Each line as its places one after the other: right, down, right, down. */
  readonly at: readonly (readonly number[])[];
}

export interface DrawnRound {
  readonly is: 'round';
  readonly ink: DrawingInk;
  /** How thick its line is, in millimetres; 0: only filled. */
  readonly wide: number;
  readonly fill?: DrawingInk;
  readonly at: Spot;
  readonly r: number;
}

export interface DrawnWords {
  readonly is: 'words';
  readonly ink: DrawingInk;
  readonly text: string;
  /** On the line the letters stand on. */
  readonly at: Spot;
  /** The size of the letters as a font counts it, in millimetres: a capital stands less high. */
  readonly size: number;
  readonly from: 'start' | 'middle' | 'end';
  readonly bold?: true;
  readonly serif?: true;
  /** Turned to the left by so many degrees round its place. */
  readonly turnDeg?: number;
}

/** The room of the company's logo: whoever draws the sheet has the picture, or draws the letters in its place. */
export interface DrawnLogo {
  readonly is: 'logo';
  /** The company's first letters. */
  readonly letters: string;
  /** Its top left corner. */
  readonly at: Spot;
  readonly wide: number;
  readonly high: number;
}

export type DrawingMark = DrawnLine | DrawnRound | DrawnWords | DrawnLogo;

/** A mark on a sheet, which says what it is of. */
export type SheetMark = DrawingMark & { readonly of: DrawingPart };

/**
 * A part of a sheet drawn to scale. Its marks are millimetres of the sheet as all are; the rest says how to
 * go back from them to metres on the ground, north up.
 */
export interface DrawingView {
  /** One to so many. */
  readonly scale: number;
  /** The compass way that looks up the sheet. */
  readonly upDeg: number;
  /** This place of the sheet is this point of the ground. */
  readonly at: Spot;
  readonly ground: GroundPoint;
  readonly marks: readonly SheetMark[];
}

/** One sheet. A drawing with more than fits goes on: the same code on the next sheet. */
export interface DrawingSheet {
  readonly code: DrawingCode;
  /** What is on no scale: tables, notes, a legend. */
  readonly page: readonly SheetMark[];
  readonly views: readonly DrawingView[];
}

/** A sheet with its frame, and what it is called. */
export interface DrawnSheet extends DrawingSheet {
  readonly frame: readonly SheetMark[];
  readonly title: string;
  /** Which sheet of its drawing it is, `1 of 2`; `null` where it is the only one. */
  readonly part: string | null;
}
