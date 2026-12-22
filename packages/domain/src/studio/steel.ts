import type { PanelRow } from './panels';
import type { SetMetres } from './roof-parts';
import type {
  SteelBolt,
  SteelBracesWord,
  SteelFoot,
  SteelFrame,
  SteelKeptJoint,
  SteelPart,
  SteelSize,
} from './steel-frame';
import type { SteelFloor, SteelLand, SteelPergola, SteelUse, SteelWalk } from './steel-ground';
import type { PartId, SteelFrameId } from './steel-ids';
import type { SteelLaid } from './steel-laid';

export * from './steel-frame';
export * from './steel-ground';
export * from './steel-ids';
export * from './steel-laid';
export * from './steel-values';

/**
 * The steel of a design (`T-M05-005`): the frames a person chose, what a hand changed on each row,
 * and what a person said of each roof's floor, its walkways and its pergolas. One optional key of the
 * design document; a design without it has no steel yet. Steel itself is worked out each time and
 * never stored: the design keeps the choice, and every number the maker used is copied into the
 * frame (`steel-frame.ts`). Every type of the steel is read from here.
 */

/**
 * A leg's place on its line: front, back, a middle one on a deep rafter (`mid` beside it says
 * which, 0 from the front), or the top leg east and west share.
 */
export const LEG_ENDS = ['front', 'middle', 'back', 'top'] as const;
export type LegEnd = (typeof LEG_ENDS)[number];

/** A leg line of a row, metres along it from its first panel edge, so it rides with the row. */
export interface SteelLine {
  readonly id: PartId;
  readonly at: number;
  readonly front?: number;
  readonly back?: number;
  /** Metres each foot slid along its rafter, middles front to back. */
  readonly mid?: readonly number[];
  /** A person put or pulled it. */
  readonly hand?: true;
}

/** How far each foot of a line slid along its rafter. */
export type LineSlides = Pick<SteelLine, 'front' | 'back' | 'mid'>;

/** Which part of a row a hand change names: a line and its end, or with no line the whole row. */
export interface SteelOnLine {
  readonly line?: PartId;
  readonly end?: LegEnd;
  readonly mid?: number;
}

export const BRACE_WAYS = ['along', 'across'] as const;
export type BraceWay = (typeof BRACE_WAYS)[number];

/** What a hand changed of a row's parts. A tent's second side may hold lists of its own (`SteelHand.far`). */
export interface SteelHandLists {
  /** Each purlin's place up the panels, metres from the low edge. */
  readonly purlins?: readonly { readonly id: PartId; readonly at: number }[];
  readonly sizes?: readonly (SteelOnLine & {
    readonly part: SteelPart;
    readonly size: SteelSize;
  })[];
  readonly feet?: readonly (SteelOnLine & { readonly foot: SteelFoot })[];
  /** A `leg_plate` bolt a person set before the plate was welded is read, and holds nothing. */
  readonly bolts?: readonly (SteelOnLine & {
    readonly joint: SteelKeptJoint;
    readonly bolt: SteelBolt;
  })[];
  /** `along`: the bay that starts at this line; `across`: front to back on this line. */
  readonly braces?:
    | readonly { readonly at: PartId; readonly way: BraceWay; readonly on: boolean }[]
    | SteelBracesWord;
  /** Where a long bar joins, metres along the row. */
  readonly joins?: readonly { readonly purlin: PartId; readonly at: number }[];
  /** A beam from leg to leg over a thing. */
  readonly beams?: readonly {
    readonly from: PartId;
    readonly to: PartId;
    readonly end: LegEnd;
    readonly mid?: number;
    readonly size: SteelSize;
  }[];
}

/** A side of a tent: the first, or the one that looks back. A plain row has only the first. */
export type TentSide = 0 | 1;

/**
 * What a hand changed on a row. A row nobody changed has none: the maker works out its lines each
 * time. The first change of a part that stands on a line (a leg, its foot, a bolt, a brace) writes
 * ALL lines of that row down, each with an id that never changes; every other change names the id.
 * So a wider bay, a longer row or a split can never make a change jump to another leg, and a page
 * with no maker can still follow the row (`steel-follow.ts`).
 */
export interface SteelHand extends SteelHandLists {
  /** This row's own "at most" and how far its bars pass the last leg; only while `lines` is absent. */
  readonly spanM?: SetMetres;
  readonly endM?: SetMetres;
  /** In order along the row. */
  readonly lines?: readonly SteelLine[];
  /** This row's own wind shield choice, when it differs from its frame's. */
  readonly shield?: boolean;
  /** The last id this row gave out: so one is never given twice. */
  readonly last?: PartId;
  /** Sag rods, in the bay that starts at this line. */
  readonly rods?: readonly PartId[];
  /**
   * A tent's second side, once a person changed one side alone: its own lists, and how far each of its
   * feet slid. It reads these and none of the hand's, so an empty one says that side has no change.
   * Absent: both sides read the hand. Read and written through `steel-hand-side.ts` alone.
   */
  readonly far?: SteelHandLists & {
    readonly slides?: readonly (Pick<SteelLine, 'front' | 'back' | 'mid'> & {
      readonly line: PartId;
    })[];
  };
  /** The row as it was when the hand changed it. */
  readonly was: { readonly across: number; readonly way: PanelRow['way']; readonly up: number };
}

/**
 * The word for a row's braces where no line says its own: the row's own *none* or *every*, else its
 * frame's *All rows* word; `null` leaves them to the maker's rule. The steel and the row's sheet both
 * read this one.
 */
export const bracesWordOf = (
  hand: Pick<SteelHand, 'braces'> | null | undefined,
  frame: Pick<SteelFrame, 'braces'>,
): SteelBracesWord | null =>
  typeof hand?.braces === 'string' ? hand.braces : (frame.braces ?? null);

/** A panel row that has steel. */
export interface SteelRow {
  /**
   * The panel row, by id. A row stays when its panel row is gone, not drawn, until the Structure step
   * names it and drops it (`steelTidied`, `steelAwaySeenEvery`).
   */
  readonly row: string;
  readonly frame: SteelFrameId;
  /**
   * `laidOf` the row when its steel was last in step with it: a row whose panels give another sum
   * changed while the steel was away, and the Structure step names it (`laidRead`).
   */
  readonly laid: SteelLaid;
  readonly hand?: SteelHand;
}

/**
 * A row a person marked *An engineer draws it* (`T-M05-005`, plan edge 214): no frame of the card can
 * hold it, so its frame comes from their engineer. The mark holds the row's sum when it was marked: a
 * row moved since (another sum) asks again; a row gone takes its mark with it.
 */
export interface SteelByEngineer {
  /** `PanelRow.id`. */
  readonly row: string;
  readonly laid: SteelLaid;
}

/** The steel of a design. A lightning rod stays in the panels' safety: this step shows and moves it. */
export interface StudioSteel {
  /** The maker's method (`STEEL_MAKER`). */
  readonly maker: number;
  readonly frames: readonly SteelFrame[];
  /** One for each panel row that has steel. */
  readonly rows: readonly SteelRow[];
  readonly floors: readonly SteelFloor[];
  readonly land?: SteelLand;
  /** How often people come to clean and check. */
  readonly use?: SteelUse;
  readonly walks: readonly SteelWalk[];
  /**
   * The first walkway offer was put off with *Not now* (`E26`): it is not asked again, and waits as
   * one line at the head of All steel until a walkway is laid. Absent: it was never put off.
   */
  readonly walkLater?: true;
  readonly pergolas?: readonly SteelPergola[];
  /** Rows an engineer draws the frame for (`SteelByEngineer`); at most one mark a row. Absent: none. */
  readonly byEngineer?: readonly SteelByEngineer[];
}
