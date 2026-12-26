import type { WalkId } from './steel';
import type { FootReach } from './steel-floor-asks';
import type { SteelClash } from './steel-said';

/**
 * What the steel's checker marks, one kind of fault each: types and their names only, on the
 * index, so the engineer's list names each without reaching the checker (`steel-faults.ts`). A foot's
 * part is one of the maker's own kinds of small part, or a plate, a mat or a base rail's end.
 */

/** The walkways' faults: another part finds them and passes them in (`walks`). */
export interface SteelWalkFault {
  readonly kind:
    | 'walk_under_glass'
    | 'walk_head_room'
    | 'walk_span'
    | 'walk_no_rail'
    | 'walk_fragile';
  readonly walk: WalkId;
  readonly m?: number;
}

/** Each fault of a table, by its place in the answer (`row`). */
export type SteelFault =
  /**
   * A foot on a thing, past an edge, on a joint or a drain, or in a way kept free: `why` says which.
   * A weights frame's feet are its mats and the two ends of each base rail; a sloped roof's are its
   * hooks, hanger bolts, roof feet, flashed feet, seam clamps and brackets; a cable frame's its anchors.
   */
  | {
      readonly kind: 'foot';
      readonly row: number;
      readonly line: number;
      readonly end: number;
      readonly why: SteelClash;
      readonly part: SteelFootPart;
    }
  /** A rail on a sloped roof standing on fewer than two supports (`n`). */
  | {
      readonly kind: 'rail_supports';
      readonly row: number;
      readonly bar: number;
      readonly n: number;
    }
  /** A bar over a hatch, a skylight or a vent. */
  | {
      readonly kind: 'over_opening';
      readonly row: number;
      readonly bar: number;
      readonly thing?: string;
    }
  /** A bar lower than a hatch's lid when it swings up, `m` over the floor. */
  | {
      readonly kind: 'lid';
      readonly row: number;
      readonly bar: number;
      readonly m: number;
      readonly thing?: string;
    }
  /** A bay along the row longer than the frame's limit, or its span and a move's slack. */
  | { readonly kind: 'span'; readonly row: number; readonly m: number; readonly most: number }
  /** An end of a run hanging past its last line farther than the rule: `line` is that last line. */
  | {
      readonly kind: 'end_hang';
      readonly row: number;
      readonly line: number;
      readonly m: number;
      readonly most: number;
    }
  /** A stretch of panels with no line of legs under it, from `x0` to `x1` along the row. */
  | { readonly kind: 'no_line'; readonly row: number; readonly x0: number; readonly x1: number }
  /** Two legs of one line farther apart along its rafter than the frame's `rafterSpanM`. */
  | {
      readonly kind: 'rafter_span';
      readonly row: number;
      readonly line: number;
      readonly m: number;
      readonly most: number;
    }
  /** The panels' low edge under the frame's least. */
  | { readonly kind: 'low_edge'; readonly row: number; readonly m: number }
  /** Less free height under a walk-under frame than the market asks, knees counted. */
  | { readonly kind: 'head_room'; readonly row: number; readonly m: number }
  /** A leg shorter than a block or a plate can take. */
  | { readonly kind: 'leg_short'; readonly row: number; readonly bar: number; readonly m: number }
  /**
   * A piece longer than a stock bar gives (`bar`: its length less the ragged end), or than people
   * carry up (`carry`): bought as its own length, or an engineer joins it.
   */
  | {
      readonly kind: 'piece_long';
      readonly row: number;
      readonly bar: number;
      readonly m: number;
      readonly most: number;
      readonly why: 'bar' | 'carry';
    }
  /** A hold the roof does not allow. */
  | { readonly kind: 'hold'; readonly row: number }
  /** A table's feet: anchors, or a tied block's bars, deeper in the slab than its share allows, the deepest and the most, mm. */
  | {
      readonly kind: 'anchor_deep';
      readonly row: number;
      readonly of: FootReach;
      readonly mm: number;
      readonly mostMm: number;
    }
  /** A bolted foot's anchor nearer the slab's edge than the anchor's edge distance: the nearest, the least, mm. */
  | {
      readonly kind: 'anchor_edge';
      readonly row: number;
      readonly line: number;
      readonly end: number;
      readonly mm: number;
      readonly leastMm: number;
    }
  /**
   * A table's feet that go into a slab with cables or hollows: bolted, tied, or a slope's hanger bolts.
   * `cast`: each stands under a leg, so a block can take its place.
   */
  | {
      readonly kind: 'slab_has';
      readonly row: number;
      readonly feet: number;
      readonly cast: boolean;
    }
  | SteelWalkFault;

export type SteelFaultKind = SteelFault['kind'];

/** A fault of a table: a walkway's faults stand on its own sheet. */
export type SteelRowFault = Extract<SteelFault, { readonly row: number }>;

/** The marks with a note of their own; the note of the worst places may name any other. */
export const STEEL_FAULTS_NOTED = [
  'hold',
  'slab_has',
] as const satisfies readonly SteelRowFault['kind'][];
export type SteelMarkedFault = Exclude<
  SteelRowFault,
  { readonly kind: (typeof STEEL_FAULTS_NOTED)[number] }
>;

/** A fault the engineer's list names by itself: the rows' low edges stand together on their own note. */
export type SteelListedFault = Exclude<SteelMarkedFault, { readonly kind: 'low_edge' }>;

/** The parts the checker reads as feet: a plate, a mat, a base rail's end, and a roof's own small feet. */
export type SteelFootPart =
  | 'plate'
  | 'mat'
  | 'base'
  | 'hook'
  | 'hanger'
  | 'roof_foot'
  | 'flashing'
  | 'seam_clamp'
  | 'bracket'
  | 'line_anchor';
