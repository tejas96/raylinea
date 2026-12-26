import type {
  CardFrame,
  CodeSizes,
  CodeWindRange,
  ReadKind,
  ReadyAsk,
  ReadyNone,
  ReadyOff,
  ReadyWord,
  RoofLineKey,
  RoofMaterial,
  RoofName,
  SteelCardNote,
  SteelFloor,
  SteelFrameNamed,
  SteelFramesPast,
  SteelMakerFrame,
  SteelStormUnknown,
  SteelTiedWhy,
} from '@raylinea/domain';
import type { SteelLightest } from './steel-card-keys';
import type { SteelChangeView } from './steel-change-view';
import type { SteelTileFigures } from './steel-figures-view';
import type { SteelTurnedView } from './steel-rails-view';

/**
 * What the Structure step's card shows: each kind of roof a line with
 * its frames and their figures, the question that comes first, the storm facts while they are not in,
 * and one yes.
 */

/** What a maker's table counts on the design's rows. */
export interface SteelKitCounted {
  /** Cable lines drawn; 0 for a kit with none. */
  readonly lines: number;
  readonly anchors: number | null;
  readonly parts: readonly { readonly name: string; readonly n: number | null }[];
}

/**
 * A storm fact the feet start from that the weather, its asking done, does not know; and the source
 * that would hold it (`null` where the site's own details lack it: the district).
 */
export interface SteelStormMissing {
  readonly kind: 'unknown';
  readonly fact: SteelStormUnknown;
  readonly source: string | null;
}

/** The storm facts the feet start from, while they are not in: still asked, not read, or not known. */
export type SteelStorm =
  | { readonly kind: 'asking' }
  | { readonly kind: 'failed'; readonly retry: () => void }
  | SteelStormMissing;

/** Each kind of a union, without one of its keys. */
type Without<Kind, Key extends PropertyKey> = Kind extends unknown ? Omit<Kind, Key> : never;

/** The same, as the card and the feet's sheet say it: *Try again* is the step's own act. */
export type SteelStormSaid = Without<SteelStorm, 'retry'>;

/**
 * A frame on the card with its figures: a ready frame with what its roof says of it, or a company
 * frame (*Saved*) by its id and typed name, with the signed limits the roof passes.
 */
export type SteelTile = SteelTileFigures & {
  /** The ready kind it is: a company frame's own kind. */
  readonly ready: CardFrame;
  readonly picked: boolean;
  readonly lightest: boolean;
  /** Its sections against the market's table for the rows' height (`sizesCode`); `null`: not read yet. */
  readonly sizes: CodeSizes | null;
} & (
    | {
        readonly kind: 'ready';
        /** Why it stands grey; a grey frame is never picked. */
        readonly off: ReadyOff | null;
        /** Its yes waits for the answer to a question its roof asks first. */
        readonly waits: boolean;
        /** Its honest words: "Not on the purlins: MNRE asks it", "Needs the panels turned". */
        readonly says: readonly ReadyWord[];
      }
    | { readonly kind: 'own'; readonly id: string; readonly name: string; readonly past: number }
  );

/**
 * A line's roofs as the card names them: its first roof's name, and how many more roofs of its kind
 * it holds; its material where the roof has no name.
 */
export interface SteelLineRoofs {
  readonly roof: RoofName | null;
  readonly others: number;
  readonly material: RoofMaterial;
}

/** One kind of roof on the card: its picked frame and that frame's numbers. */
export interface SteelCardLine extends SteelLineRoofs, SteelTileFigures {
  readonly key: RoofLineKey;
  /** Its roofs, by id: the camera goes to them as the line opens. */
  readonly on: readonly string[];
  readonly panels: number;
  readonly picked: CardFrame | null;
  /**
   * Over steel that stands, the steel the yes keeps on the line (*As now*, *Fewer legs*), named as the bar
   * names a steel; `frame` `null`: the roof stands with no steel, and the yes writes none there. `null`:
   * the yes writes its picked frame.
   */
  readonly kept: SteelFrameNamed | null;
  /** The company frame picked on the line, by its name; `null`: a ready frame. */
  readonly name: string | null;
  /** The roof takes no frame, and why. */
  readonly none: ReadyNone | null;
  /** One of the three questions without which no steel is drawn waits. */
  readonly blocked: boolean;
  /** A roof garden's wet soil: its depth (said, else the start), mm, and its kilos on a square metre. */
  readonly soil: { readonly mm: number; readonly kgM2: number } | null;
}

/** The question the card puts first, the most serious one of every line. */
export interface SteelCardAsk {
  readonly line: RoofLineKey;
  readonly ask: ReadyAsk;
  /** The yes waits for it; else the steel stands on a start value until it is answered. */
  readonly waits: boolean;
  /** The start value the steel stands on meanwhile, in the question's own unit; `null` with none. */
  readonly start: number | null;
}

/** The yes, and what it says. */
export type SteelYes =
  /** One kind of roof: *Use this steel*, *Use these rails*, *Use the in-roof kit*… */
  | { readonly kind: 'use'; readonly ready: CardFrame }
  /** Several lines: *Use these 2*. */
  | { readonly kind: 'all'; readonly lines: number }
  /** One line of several, by its roofs' name: the others get no steel, or keep theirs. */
  | ({ readonly kind: 'for' } & SteelLineRoofs)
  /** Rail-less on upright panels: they turn in Panels first. */
  | { readonly kind: 'turn' };

/** A maker's system picked on the card: its own words in place of the frames. */
export interface SteelKitView {
  readonly ready: SteelMakerFrame;
  /** The maker the company typed; `null`: none yet, or its list is not in (`read`). */
  readonly maker: string | null;
  /**
   * The company's frames are being read, are in, or could not be read (*Try again*: `makersAgain`).
   * Only once they are in does a missing maker say "add one first".
   */
  readonly read: ReadKind;
  readonly floor: SteelFloor | null;
  readonly line: RoofLineKey;
  /**
   * What the maker's table counts on this line's rows alone (`R16`, `R17`, `kitCountedOf`); `null` until
   * its steel is in.
   */
  readonly counted: SteelKitCounted | null;
  /**
   * What the system says of its rows (`R16`, `R17`): rows it cannot hold or close, a table short of
   * anchors, rows an engineer draws — each with its key and the way on, the Panels step's move
   * (`null`: none); rows no frame holds may instead be marked *An engineer draws it* (`draws`).
   */
  readonly notes: readonly {
    readonly note: SteelCardNote;
    readonly key: string;
    readonly act: 'move' | 'close' | null;
    /** Its panel rows, by id: the way on picks the first in Panels. */
    readonly rows: readonly string[];
    readonly draws: boolean;
  }[];
}

/**
 * How the yes stands: `open` to press; `waits`, off — a question it waits on, nothing to change, no
 * roof that takes steel; `busy`, a steel it saves or reads is still worked out, so a quiet working mark
 * sits on it; `making`, the same for longer than a moment, so the card says "Making the steel…";
 * `failed`, a steel it takes could not be made, which is why it stands off (*Try again*:
 * `moves.retry`).
 */
export type SteelYesState = 'open' | 'waits' | 'busy' | 'making' | 'failed';

/** The yes as its button draws it, in every state: off, or with its quiet working mark. */
const YES_BUTTON: Readonly<
  Record<SteelYesState, { readonly disabled: boolean; readonly loading: boolean }>
> = {
  open: { disabled: false, loading: false },
  waits: { disabled: true, loading: false },
  busy: { disabled: false, loading: true },
  making: { disabled: false, loading: true },
  failed: { disabled: true, loading: false },
};
export const yesButtonOf = (state: SteelYesState) => YES_BUTTON[state];

export interface SteelCardView {
  readonly panels: number;
  readonly lines: readonly SteelCardLine[];
  /** The line whose frames stand open; `null`: the lines stand, one a kind of roof. */
  readonly open: SteelCardLine | null;
  /** The open line's frames. */
  readonly tiles: readonly SteelTile[];
  /**
   * The lightest of the open line, by its key (a tile's, or a lead's): chosen once every weight is in,
   * till then the one shown before; `null` with none.
   */
  readonly lightest: SteelLightest | null;
  /**
   * Every note of the steel picked, the most serious first; the question the card puts first is left
   * out, as its own row says it.
   */
  readonly notes: readonly SteelCardNote[];
  readonly first: SteelCardAsk | null;
  /** The code its start sizes come from (`MNRE 318/17/2024`); `null`: the app's own sizes. */
  readonly code: string | null;
  /**
   * The market's table of sizes the tiles are read against (`SteelTile.sizes`): *Lightest* names it where
   * the frame meets it, never goes to one under it, and one under it says so. `null` in a market with none.
   */
  readonly sizesCode: string | null;
  /** The code's wind of the place; `null` where it is not known here. */
  readonly codeWind: CodeWindRange | null;
  /** Block feet start tied into the slab, and why. */
  readonly tied: SteelTiedWhy | null;
  /**
   * The storm facts are not in, so feet start plain: still asked, the weather could not be read (*Try
   * again*: `moves.weatherAgain`), or one is not known once the asking is done. `null` once they are in,
   * where feet start tied from one that is, or where the steel stands on no blocks.
   */
  readonly storm: SteelStormSaid | null;
  /** The yes; `null`: no roof can take steel until a question is answered. */
  readonly yes: SteelYes | null;
  /**
   * `open` once every steel the yes takes is made as asked now, and no question it waits on is open;
   * a yes that turns the panels, once rail-less's own questions are answered and the turned count is in
   * and lays at least one; over steel that stands, not while the yes would change nothing (*Nothing to
   * change*), nor while the steel it writes holds more frames than a design keeps (`framesPast`).
   */
  readonly yesState: SteelYesState;
  /**
   * The steel the yes writes needs more frames than a design keeps (`needs` against `most`), so the pick
   * is refused in words and the yes waits: no roof is ever left with no frame. `null` within them.
   */
  readonly framesPast: SteelFramesPast | null;
  /** The notes' steel is still worked out: their row keeps its place, quiet, until they come. */
  readonly notesComing: boolean;
  /**
   * The company's own frames could not be read, so the lines show their ready frames alone (*Try
   * again*: `SteelRoofMoves.makersAgain`); a maker's own card says it in its maker row instead.
   */
  readonly ownsFailed: boolean;
  /** The panels on the roofs and their kWp as the Panels step shows a size, beside *Turn them in Panels*. */
  readonly turn: {
    readonly panels: number;
    readonly kwp: number | null;
    /** Its panel rows, by id: what turning lays again. */
    readonly rows: readonly string[];
    /** The same rows turned, by the Panels step's own layout; `null` until it is asked. */
    readonly turned: SteelTurnedView | null;
  } | null;
  readonly kit: SteelKitView | null;
  /** Over steel that stands: what it changes; `null` on the first card. */
  readonly change: SteelChangeView | null;
}
