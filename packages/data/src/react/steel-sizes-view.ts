import type { LegEnd, SteelBarKind, SteelPick, SteelRowNumber, SteelSize } from '@raylinea/domain';

export type { SteelPartName } from '@raylinea/domain';

/**
 * The sizes on the steel, as the step hands them to the page: each size a person may
 * read off the steel, at its world points, in the order a person looks at them, and what a tap on it
 * opens. The page places them on its screen (`steelSizesLaid`) and writes each in the reader's words.
 */

/** The section a part is pictured by: its glyph draws these. */
export type SteelShown = Pick<SteelSize, 'shape' | 'h' | 'b' | 't' | 'lip'>;

/** A point of the world: east, north and up from the pin, in metres. */
export type WorldPoint = readonly [number, number, number];

/**
 * What a size is: one mark a row from far (`row`), its spacing, its ends, its free height, its tilt,
 * each leg, each rail on a roof, the weight on each foot; and at a joint the names of its parts.
 */
export type SteelSizeKind =
  | 'row'
  | 'span'
  | 'end'
  | 'free'
  | 'tilt'
  | 'leg'
  | 'rail'
  | 'weight'
  | 'name';

/** How far the lines of legs of a row stand apart: the least and the most of its bays, one number where all are alike. */
export interface SteelApart {
  readonly fromM: number;
  readonly toM: number;
}

/** What a size says, in numbers: the page writes it in the reader's units and words. */
export type SteelSizeSaid =
  /** From far: how many legs, and how far they stand apart; `null` for one line of them. */
  | { readonly kind: 'row'; readonly legs: number; readonly apart: SteelApart | null }
  /** The same of a table on its roof: its rails, and how far apart most supports stand (`null`: not known). */
  | { readonly kind: 'rails'; readonly rails: number; readonly apartM: number | null }
  /** The same of a rail-less one: its brackets, or its clamps on the seams. */
  | { readonly kind: 'brackets'; readonly brackets: number }
  | { readonly kind: 'seam_clamps'; readonly clamps: number }
  | { readonly kind: 'length'; readonly m: number }
  /** A rail on a roof: its part, its section and its length. */
  | {
      readonly kind: 'rail';
      readonly part: SteelBarKind;
      readonly section: string;
      readonly m: number;
    }
  | { readonly kind: 'free'; readonly m: number }
  | { readonly kind: 'tilt'; readonly degrees: number }
  /** The weight on a foot when nothing blows, and what the foot is. */
  | { readonly kind: 'weight'; readonly kg: number; readonly on: 'block' | 'foot' | 'support' }
  /** A bar's name: its part and its section (`C 70 × 40 × 15 × 2.0`). */
  | { readonly kind: 'part'; readonly part: SteelBarKind; readonly section: string }
  /** A block: its size in mm and its own weight. */
  | {
      readonly kind: 'block';
      readonly mm: readonly [number, number, number];
      readonly kg: number;
    }
  | { readonly kind: 'bolts'; readonly count: number; readonly bolt: string }
  | { readonly kind: 'clamp'; readonly bolt: string };

/** What a tap on a size opens: a row's number, or the part it measures. */
export type SteelSizeOpens =
  | { readonly number: SteelRowNumber; readonly row: number }
  | { readonly pick: SteelPick }
  | null;

export interface SteelSizeMark {
  readonly id: string;
  readonly kind: SteelSizeKind;
  /** Its table, by its place in the maker's answer. */
  readonly table: number;
  /** Its two ends on the steel; a size with one point hangs on it. */
  readonly a: WorldPoint;
  readonly b?: WorldPoint;
  readonly said: SteelSizeSaid;
  /** Equal sizes of one group join into one mark that counts the whole group: "0.82 m × 4". */
  readonly group?: string;
  /** A leg's own length: its bar, whose joint can name its parts. */
  readonly leg?: number;
  readonly opens: SteelSizeOpens;
  /** Orange: what a person must look at (a leg with no free place). */
  readonly look?: boolean;
}

/** The picked part: its name for the foot, and its bars and small parts for the studio blue. */
export interface SteelPartView {
  readonly pick: SteelPick;
  /** A bar's kind; `null` for a small part. */
  readonly part: SteelBarKind | null;
  /** A small part's kind, by the maker's name (`STEEL_SPOT_KINDS`); `null` for a bar. */
  readonly spot: string | null;
  readonly end: LegEnd | null;
  /** Its section's name, and the section as its glyph draws it; `null` for a part with none. */
  readonly section: string | null;
  readonly size: SteelShown | null;
  /** How long it is; `null` for a small part. */
  readonly lengthM: number | null;
  /** In the maker's lists: the 3D draws them in the studio blue. */
  readonly bars: readonly number[];
  readonly spots: readonly number[];
}

export interface SteelSizesView {
  /** *Sizes* is on: every size of the steel stands ready; else only those of what is open: all stand. */
  readonly on: boolean;
  readonly marks: readonly SteelSizeMark[];
  /** The marks of each group, every one of them, so a joined mark counts the whole row. */
  readonly groups: ReadonlyMap<string, readonly SteelSizeMark[]>;
  /** The names at a leg's joint: its section, the rafter, the purlin, the foot, the bolts, a clamp. */
  readonly jointOf: (leg: number) => readonly SteelSizeMark[];
  /** The picked part's marks: always shown, in the studio blue. */
  readonly picked: readonly string[];
  readonly part: SteelPartView | null;
}

/** One number of a row, open at the foot. Metres; the page writes them in the reader's units. */
export interface SteelNumberView {
  readonly table: number;
  readonly number: SteelRowNumber;
  /** How many panels the row holds. */
  readonly panels: number;
  /** What the row stands at now: a person's, or its frame's. */
  readonly metres: number;
  /** A person set it: the arrow back to automatic shows. */
  readonly hand: boolean;
  /**
   * The one range of the number: the slider's ends, what may be typed and the range said while typing
   * — the usual stretch, widened to hold the number now, inside what a reader takes.
   */
  readonly min: number;
  readonly max: number;
}

/** A length of a sheet, as `StudioSteelNumber` takes it. */
export type SteelLengthView = Pick<SteelNumberView, 'metres' | 'hand' | 'min' | 'max'>;

/** The acts of the sizes on the steel and of a picked part. */
export interface SteelSizesMoves {
  /** A part picked on the steel; `null` lets the picked one go. */
  readonly pickPart: (pick: SteelPick | null) => void;
  /** A tap on a size: a row's number opens, or the part it measures is picked. */
  readonly openSize: (opens: SteelSizeOpens) => void;
  /** The number open at the foot, set by a person, or back to automatic (`null`): one Undo step. */
  readonly setNumber: (metres: number | null) => void;
}
