import type { GroundPoint } from './ground';
import type { Stored } from './roof-parts';

/**
 * A drawing of a design on an A3 sheet: one list of lines, circles and words, in millimetres from the
 * sheet's top left corner. Whatever shows a sheet reads this list, so no two ever differ.
 */

/** The drawings of a set, in the order they are bound. G: general; E: electrical; S: structure. */
export const DRAWING_CODES = [
  ...(['G-01', 'G-02', 'G-03', 'G-04', 'G-06'] as const),
  ...(['E-01', 'E-02', 'E-03', 'E-04', 'E-05', 'E-06', 'E-07', 'E-08'] as const),
  ...(['S-01', 'S-06'] as const),
] as const;
export type DrawingCode = (typeof DRAWING_CODES)[number];

/** A3, lying. */
export const DRAWING_MM = { wide: 420, deep: 297 } as const;

/** A dashed line of a sheet: so many millimetres of it, then so many without. */
export const DRAWING_DASH_MM = [2, 1.2] as const;

/** The letters in the place of a logo, as a share of its height. */
export const LOGO_LETTERS = 0.42;

/** How a mark looks: a sheet gives each ink its colour. */
export const DRAWING_INKS = [
  'ink',
  'soft',
  'thin',
  /** A length, its line and its ends. */
  'size',
  'panel',
  /** What a panel is filled with. */
  'glass',
  'floor',
  'thing',
  /** Too narrow to walk. */
  'tight',
  /** The head of a table. */
  'head',
  /** A rail, a lifeline, a walkway; in the steel its rafters, beams and under-rails. */
  'guard',
  /** What a person has to see: no sign, a fault, a cable with no way. */
  'warn',
  'paper',
  /** An earth wire and its sign. */
  'earth',
  /**
   * Solar power on the customer's page, a plate that tells of more than one supply, an LA with its strip, a ray of
   * the sun, and what holds the steel to a roof.
   */
  'sun',
  /** Power from the grid there, a plate that says what to do; in the steel its purlins, rails and base bars. */
  'act',
  /** The plate that tells a fire crew of the solar. */
  'safe',
  /** The triangle that warns of a shock. */
  'shock',
  /** Strings that lie beside each other. */
  'string_1',
  'string_2',
  'string_3',
  'string_4',
  'string_5',
  'string_6',
] as const;
export type DrawingInk = (typeof DRAWING_INKS)[number];

/** What a mark is of, however it looks: a CAD file puts each on a layer of its own. */
export const DRAWING_PARTS = [
  'frame',
  'title',
  'table',
  'legend',
  'note',
  'north',
  'scale',
  'roof',
  /** The inside of a wall round a roof, from above; a wall with its floor from before it; the ground from the side. */
  'wall',
  /** Where two sides of a roof meet. */
  'fold',
  'hole',
  /** What stands on a roof or beside it. */
  'thing',
  'panel',
  'walkway',
  /** A rail or a lifeline. */
  'rail',
  /** The ground of a gap too narrow to walk. */
  'narrow',
  /** The place that a list measures from. */
  'start',
  'equipment',
  'size',
  /** The number of a table, a line of them, a panel, a string or a part. */
  'number',
  'name',
  /** How high a roof stands. */
  'level',
  /** Where power flows. */
  'cable',
  /** The sign of a device, on a diagram. */
  'symbol',
  /** The line round what stands in one box. */
  'board',
  'earth',
  /** A leg, a post or a foot of the steel. */
  'leg',
  /** The other bars of the steel. */
  'steel',
  /** What the steel stands on, or is held to a roof with. */
  'block',
  /** A point that a surveyor sets out. */
  'point',
  /** A string from panel to panel. */
  'string',
  /** A plate or a label that is made for the site. */
  'plate',
] as const;
export type DrawingPart = (typeof DRAWING_PARTS)[number];

/** A place on the sheet: right from its left edge, down from its top. */
export type Spot = readonly [number, number];

export interface DrawnLine {
  readonly is: 'line';
  readonly ink: Stored<DrawingInk>;
  /** How thick, in millimetres; 0: only filled. */
  readonly wide: number;
  readonly fill?: Stored<DrawingInk>;
  readonly dashed?: true;
  readonly closed?: true;
  /** Each line as its places one after the other: right, down, right, down. */
  readonly at: readonly (readonly number[])[];
}

export interface DrawnRound {
  readonly is: 'round';
  readonly ink: Stored<DrawingInk>;
  /** How thick its line is, in millimetres; 0: only filled. */
  readonly wide: number;
  readonly fill?: Stored<DrawingInk>;
  readonly at: Spot;
  readonly r: number;
}

/** Which end of a word stands on its place. */
export const WORD_ENDS = ['start', 'middle', 'end'] as const;
export type WordEnd = (typeof WORD_ENDS)[number];

export interface DrawnWords {
  readonly is: 'words';
  readonly ink: Stored<DrawingInk>;
  readonly text: string;
  /** On the line the letters stand on. */
  readonly at: Spot;
  /** The size of the letters as a font counts it, in millimetres: a capital stands less high. */
  readonly size: number;
  readonly from: WordEnd;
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
export type SheetMark = DrawingMark & { readonly of: Stored<DrawingPart> };

/**
 * A part of a sheet drawn to scale. Its marks are millimetres of the sheet as all are; the rest says how to go
 * back from them to metres on the ground, north up. What is seen from before or from the side lies on no ground:
 * there only the scale holds.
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

/** A sheet as the design draws it, whoever its set is for. */
export interface DrawingPage extends Omit<DrawingSheet, 'code'> {
  readonly code: Stored<DrawingCode>;
  readonly title: string;
  /** Which sheet of its drawing it is, `1 of 2`; `null` where it is the only one. */
  readonly part: string | null;
}

/** A sheet with its frame, which says whose the set is. */
export interface DrawnSheet extends DrawingPage {
  readonly frame: readonly SheetMark[];
}
