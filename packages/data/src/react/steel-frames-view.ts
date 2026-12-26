import type { SteelFrameSigned } from '@raylinea/contracts';
import type {
  EngineerFrame,
  LimitLine,
  Read,
  RoofHere,
  SteelFrameId,
  SteelLimits,
  SteelMarketFacts,
  SteelReady,
} from '@raylinea/domain';

/**
 * A company's own frames in the Structure step: More → *Your own frames* lists the
 * design's frames and the company's; a company frame opens with this roof's facts beside its signed
 * limits; *Keep this frame* keeps a design's frame as the company's with who signed it; *Use it* puts
 * the company's frame under the design's rows, one Undo step.
 */

/** A frame of the design, as the list names it (`EngineerFrame`), with its legs. */
export interface DesignFrameShown extends EngineerFrame {
  /** Its legs' section by name, as they stand; `null`: no legs. */
  readonly legs: string | null;
}

/** A company frame: its signer, its limits beside this roof's facts, and its copy in the design. */
export interface OwnFrameShown {
  readonly id: string;
  readonly name: string;
  readonly ready: SteelReady;
  readonly signed: SteelFrameSigned | null;
  readonly limits: SteelLimits;
  readonly lines: readonly LimitLine[];
  /** How many of the lines go past what was signed. */
  readonly past: number;
  /** Rows of the design on its copy; `null`: the design holds no copy of it. */
  readonly rows: number | null;
  /** The company signed it again after this design took its copy: the day. */
  readonly againOn: string | null;
  /** The reader may archive it: an approver, or a frame no one signed. */
  readonly archivable: boolean;
}

/** What stands in the frames' sheet. */
export type FramesPage =
  | { readonly kind: 'list' }
  /** A company frame, its limits beside this roof. */
  | { readonly kind: 'frame'; readonly id: string }
  /** A design's frame kept as the company's. */
  | { readonly kind: 'keep'; readonly frame: SteelFrameId }
  /** Who signed a company frame, and up to what. */
  | { readonly kind: 'sign'; readonly id: string }
  /** Twelve frames stand: one gives its place, the least used first. */
  | { readonly kind: 'full'; readonly id: string; readonly frames: readonly SteelFrameId[] }
  /** *Archive* waits for its yes. */
  | { readonly kind: 'archive'; readonly id: string };

/** What a person typed of a frame: its name, who signed it (`null`: no one yet) and its limits. */
export interface FrameTyped {
  readonly name: string;
  readonly signed: SteelFrameSigned | null;
  readonly limits: SteelLimits;
}

export interface FramesMoves {
  readonly open: (page: FramesPage) => void;
  /** Back to the list; from the list, the sheet closes. */
  readonly back: () => void;
  readonly keep: (frame: SteelFrameId, typed: FrameTyped) => void;
  readonly sign: (id: string, typed: FrameTyped) => void;
  /** *Use it*; with `instead`, that frame of the design gives its place. */
  readonly use: (id: string, instead?: SteelFrameId) => void;
  readonly archive: (id: string) => void;
  /** *Ask the engineer*: the engineer's list. */
  readonly engineer: () => void;
}

export interface FramesScreen {
  readonly page: FramesPage;
  readonly design: readonly DesignFrameShown[];
  /** The company's frames, read while the sheet is open. */
  readonly company: Read<readonly OwnFrameShown[]>;
  /** This roof's own facts; a design's frame starts its limits from its own. */
  readonly here: RoofHere;
  /** The classes of land the market's wind code names, to pick from; `null`: none, so the land is typed. */
  readonly land: SteelMarketFacts['land'];
  /** The reader may say who signed: `studio.approve_designs`. */
  readonly approver: boolean;
  readonly editable: boolean;
  /** A send is out: the sheet's buttons wait. */
  readonly sending: boolean;
  /**
   * What the last send met; `null` with nothing to say. `gone`: the frame is no longer in this design
   * (or no longer listed), so nothing was sent; `unlinked`: the company kept it, but this design could
   * not take the link (full, a question waiting) — *Keep* again would make a second one.
   */
  readonly said: 'failed' | 'conflict' | 'signed' | 'no_rows' | 'gone' | 'unlinked' | null;
  readonly moves: FramesMoves;
}
