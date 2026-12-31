import type { DrawingsPart } from '@raylinea/contracts';
import type {
  DesignSignRefusal,
  DrawingStage,
  DrawingWords,
  DrawnSet,
  SiteChange,
} from '@raylinea/domain';
import type { SignsUnread, SignTrouble } from './approval-view';
import type { ResultNote } from './result-note-view';

/**
 * What the drawings of a design are for: for approval, for construction, or as built; and what changed on the site
 * since the version that the crew built from.
 */

/** A change that a person wrote. */
export interface WrittenChange extends SiteChange {
  /** Tells it from the others, also from one with the same words. */
  readonly key: string;
}

/** What is said of the drawings, as this device knows it. */
export interface StageSaid {
  /** The line that says it; `null`: nobody said anything yet. */
  readonly line: string | null;
  /** `null`: a newer release says another one. */
  readonly stage: DrawingStage | null;
  readonly construction: {
    readonly version: number;
    readonly at: string;
    /** The design is not as that version was; `null`: the design is on its way to the server, so nobody knows. */
    readonly changed: boolean | null;
  } | null;
  /**
   * What the sheets of the design as it stands say (`stageOnSheets`): for approval also while nobody knows if it
   * changed. `null`: a newer release says another one.
   */
  readonly onSheets: DrawingStage | null;
  /** The version that has the drawings as they stand; `null`: none has, or nobody knows yet. */
  readonly asVersion: number | null;
  /** What a person wrote, in their order. */
  readonly changes: readonly WrittenChange[];
  readonly mayChange: boolean;
}

/** Why a press was not kept. */
export type StageTrouble = Exclude<SignTrouble, DesignSignRefusal>;

export type StageSending =
  | { readonly kind: 'idle' }
  /** `stage`: the one that was picked; `null`: the list of changes is on its way. */
  | { readonly kind: 'sending'; readonly stage: DrawingStage | null }
  | { readonly kind: 'failed'; readonly why: StageTrouble };

/** The page *After the build*. */
export interface AfterBuildShown {
  /** `null`: it was never read. */
  readonly said: StageSaid | null;
  /** What is said of the design as it stands is still read, or could not be; `null`: it is read. */
  readonly unread: SignsUnread | null;
  readonly sending: StageSending;
  /** Works the drawings out, with what changed; `null` until the steps before are worked out. */
  readonly tell: ((words: DrawingWords) => DrawnSet) | null;
  /** Something the drawings show is still worked out, or still read. */
  readonly coming: boolean;
  /** The design that the crew built from could not be read: reads it again. `null`: it could. */
  readonly again: (() => void) | null;
  /** What else of the drawings could not be read (`DrawingsScreen.moves.readAgain`): the list may lack what they show. */
  readonly lacks: readonly DrawingsPart[];
  /** The steps that could not be worked out. */
  readonly failed: readonly ResultNote[];
}

export interface AfterBuildScreen {
  /** `null`: the page is closed. */
  readonly shown: AfterBuildShown | null;
  /** What is said now, also with the page closed; `null`: not read. */
  readonly said: StageSaid | null;
  readonly moves: {
    readonly say: (stage: DrawingStage) => void;
    /** The design as it is now is for construction, and the written changes go. */
    readonly sayNow: () => void;
    /**
     * Puts `next` in the place of `was` in the written list. No `was`: it is a new one; no `next`: it is taken out.
     * Answers whether it was kept.
     */
    readonly change: (was: WrittenChange | null, next: SiteChange | null) => Promise<boolean>;
    readonly readAgain: () => void;
  };
}
