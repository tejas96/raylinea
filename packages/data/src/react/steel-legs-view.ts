import type {
  GroundPoint,
  LegBayRule,
  LegEnd,
  LegShape,
  LegSheet,
  PartScope,
  SizedPart,
  SteelSize,
  TentSide,
} from '@raylinea/domain';
import type { SteelLengthView, WorldPoint } from './steel-sizes-view';

/**
 * A picked leg as the Structure step hands it to the page (`T-M05-005`): the acts its pill holds, what a pull of it may do, its two sheets, and the legs a
 * finger places. Lengths in metres, points east, north and up from the pin; the page writes them in
 * the reader's units.
 */

/** The acts on the picked part's pill: each shows only where it works on this part. */
export interface SteelLegActs {
  readonly copy: boolean;
  readonly shape: boolean;
  readonly height: boolean;
  /** Its foot's sheet, where the step has it. */
  readonly foot: boolean;
  readonly out: boolean;
}

/** What a pull of the picked leg reads: the ways it goes, how far, and the spacing it is told against. */
export interface SteelLegPull {
  readonly table: number;
  readonly line: number;
  readonly end: LegEnd;
  readonly mid: number;
  /** The side of a tent it stands on. */
  readonly side: TentSide;
  /** Along the row, level; up the tilt; how far a metre up the tilt goes over the floor. */
  readonly along: WorldPoint;
  readonly up: WorldPoint;
  readonly flat: number;
  /** The leg's foot and its top: the pull reads the floor at the foot's height. */
  readonly base: WorldPoint;
  readonly top: WorldPoint;
  /** The bars that go with the line along the row, by their place in the maker's list; the leg's own. */
  readonly lineBars: readonly number[];
  readonly legBar: number;
  /** The line's place along the row, and its neighbours' in its run; `null` past an end. */
  readonly at: number;
  readonly prev: number | null;
  readonly next: number | null;
  /** How far the line may go along, and the foot along its rafter, each way. */
  readonly alongMin: number;
  readonly alongMax: number;
  readonly slideMin: number;
  readonly slideMax: number;
  /** The row's spacing at most, and the bay past which a sag rod is asked. */
  readonly spanM: number;
  readonly sagRodM: number;
}

/** A place for legs a finger found: its table, where along it, the ghost's way there. */
export interface SteelPlaced {
  readonly table: number;
  readonly at: number;
  /** The line whose bars the ghost copies, and the way from it to the place. */
  readonly line: number;
  readonly by: WorldPoint;
  /** How far the lines either side stand; `null` past an end. */
  readonly prevM: number | null;
  readonly nextM: number | null;
}

/** A section of the market's pack offered for the legs, and the table it comes from. */
export interface SteelSizeOffer {
  readonly key: string;
  readonly size: SteelSize;
  /** Its name as the trade writes it: `SHS 50 × 50 × 2.6`. */
  readonly name: string;
  readonly source: string;
}

/** What a pull under way says: the bays either side, and the rule-book line the longer passes. */
export interface SteelPullSaid {
  readonly before: number | null;
  readonly after: number | null;
  readonly past: { readonly bayM: number; readonly rule: LegBayRule } | null;
}

/** A part's section: the eight shapes, each shape's sizes, the switch and what changed. */
export interface SteelShapeSheet {
  /** The part the sheet sizes: the picked leg, rafter, purlin, brace or beam. */
  readonly part: SizedPart;
  /** The picked part's section now. */
  readonly size: SteelSize | null;
  /** Each shape's sizes in the pack, smallest first; a shape with none takes a size typed. */
  readonly offers: Readonly<Record<LegShape, readonly SteelSizeOffer[]>>;
  /** What a size typed of each shape is made of and graded, as the pack's own of it. */
  readonly like: Readonly<Record<LegShape, Pick<SteelSize, 'mat' | 'grade'>>>;
  readonly scope: PartScope;
  /**
   * What the switch offers for this part (`SIZED_SCOPES`): a purlin has no *This part*, and *All* stands
   * only where it reaches more than the one row.
   */
  readonly scopes: readonly PartScope[];
  /** The rows on the part's frame, and how many keep a size of their own for it. */
  readonly rows: number;
  readonly keep: number;
  /**
   * Kilos of steel more (or less) since the sheet opened, whole, or to a tenth under 10 kg; `null` while
   * the maker has not answered.
   */
  readonly kgMore: number | null;
}

/** A length of the height sheet, in metres: its slider's stretch and what may be typed. */
export type SteelLegLength = SteelLengthView;

/** The small side view of the height sheet, true to size: metres over the floor, from the front foot. */
export interface SteelHeightFigure {
  readonly tiltDeg: number;
  readonly lowM: number;
  /** Each leg, front to back: where it stands across, its top (to draw it), its own length. */
  readonly legs: readonly { readonly x: number; readonly top: number; readonly long: number }[];
  /** The panels' edge, low to high. */
  readonly panel: readonly [readonly [number, number], readonly [number, number]];
}

/** What the panels behind see of the height: as before, or how many lie in shade at midwinter. */
export type SteelHeightSun =
  | { readonly kind: 'same' }
  | { readonly kind: 'shades'; readonly rows: number };

/** The row's height: the Panels step's own number, the rule's least, the legs it gives. */
export interface SteelHeightSheet {
  /** The row's number as All steel says it: its table's place, from 1 (`rowNameOf`). */
  readonly number: number;
  readonly low: SteelLegLength;
  /** The least low edge the rule asks, and the free height a walk-under frame starts at. */
  readonly leastM: number;
  readonly walkUnderM: number | null;
  readonly frontM: number | null;
  readonly backM: number | null;
  readonly sun: SteelHeightSun | null;
  readonly figure: SteelHeightFigure | null;
  readonly scope: Exclude<PartScope, 'part'>;
  /** What the switch offers: *This row*, and *All* where it reaches more than the one row. */
  readonly scopes: readonly PartScope[];
  /** The rows *All* changes: every one held and standing as this one does. */
  readonly rows: number;
}

/** A size a person typed (*Your own size*): four numbers in mm and the weight a metre. */
export interface SteelOwnSize {
  readonly shape: LegShape;
  readonly h: number;
  readonly b: number;
  readonly t: number;
  readonly lip: number | null;
  readonly kgM: number;
}

/** The acts on a picked leg (`T-M05-005`): each change one Undo step through the step's commit. */
export interface SteelLegMoves {
  readonly openSheet: (sheet: LegSheet) => void;
  /** The foot's sheet of the picked leg. */
  readonly openFoot: () => void;
  readonly setScope: (scope: PartScope) => void;
  readonly setSize: (size: SteelSize) => void;
  /** `false` where the numbers are outside what a reader takes: nothing is saved. */
  readonly setOwnSize: (typed: SteelOwnSize) => boolean;
  readonly setHeight: (metres: number) => void;
  /** A pull let go: the line along the row, or the foot along its rafter, this far. */
  readonly pulled: (way: 'along' | 'slide', byM: number) => void;
  /** An arrow key on a picked leg: 5 cm, 1 cm with Shift, the way it points on the screen. */
  readonly nudge: (screenEast: number, screenNorth: number, turn: number, fine: boolean) => boolean;
  readonly takeOut: () => void;
  readonly copy: () => void;
  readonly add: () => void;
  /** The free place nearest where a finger points, on the line of sight at each height. */
  readonly placeFind: (sight: (heightM: number) => GroundPoint | null) => SteelPlaced | null;
  readonly placeAt: (placed: SteelPlaced) => void;
}

export interface SteelLegsScreen {
  /** The picked part's acts; `null` with nothing picked, or for a reader who may only look. */
  readonly acts: SteelLegActs | null;
  readonly pull: SteelLegPull | null;
  readonly shape: SteelShapeSheet | null;
  readonly height: SteelHeightSheet | null;
  /** Legs being placed: a copy of the picked one, or a new line; `null` while none are. */
  readonly placing: { readonly copy: boolean } | null;
  /** A leg's sheet, legs being placed, or a leg taken out holds the foot over the bar. */
  readonly open: boolean;
  /** *Add a leg*: legs to place; `null` for a reader who may only look, or with no lines of legs to add to. */
  readonly add: (() => void) | null;
  /** What a pull of the picked leg along its row says, this far under the finger. */
  readonly pullSaid: (byM: number) => SteelPullSaid | null;
  readonly moves: SteelLegMoves;
}
