import type { SteelFloor } from './steel';
import type { SteelPlateMm } from './steel-bolt-fit';
import { STEEL_NOTE_ORDER, type SteelCardNote, steelNoteKeyOf } from './steel-notes';

/**
 * The notes of the engineer's list: the card's own, and those the rows, the frames'
 * kinds and what stands round the steel raise for an engineer; each by its own key among them.
 */

/** What the maker and the design raise for an engineer, beside the card's own notes. */
export type EngineerNote =
  | SteelCardNote
  /** Rows whose low edge stands under the pack's least, and their numbers where the checker named them. */
  | {
      readonly kind: 'low_edge';
      readonly rows: number;
      readonly leastM: number;
      readonly named: readonly number[];
    }
  /** Rows people walk under: the free height under the beams. */
  | { readonly kind: 'walk_under'; readonly rows: number; readonly freeM: number | null }
  /** Rail-less brackets on a sheet: its thickness and its ribs. */
  | { readonly kind: 'railless'; readonly sheetMm: number; readonly ribMm: number }
  /** A cable frame's pull, and what takes it. */
  | {
      readonly kind: 'cable';
      readonly maker: string;
      readonly anchor: NonNullable<SteelFloor['cableAnchor']> | null;
    }
  /** An in-roof kit: heat behind the panels, and the maker's test papers. */
  | { readonly kind: 'in_roof'; readonly maker: string }
  /** A pergola whose beams no source sizes, nor the joints on them. */
  | { readonly kind: 'pergola' }
  /** Raised blocks on a roof garden stand loose on the slab: their weight alone keeps the frame down. */
  | { readonly kind: 'raised' }
  /** Panels held by bolts through their own holes: only the holes their maker allows. */
  | { readonly kind: 'holes' }
  /**
   * Each leg meets its rafter through a cleat plate (ours, confirm): the plates' sides (width, length,
   * thickness, mm), the bolts of one joint and their size.
   */
  | {
      readonly kind: 'cleats';
      readonly plates: readonly SteelPlateMm[];
      readonly bolts: number;
      readonly d: number;
    }
  /** The lightning rods: each one's height, and how it stands to the panels. */
  | { readonly kind: 'rods'; readonly rods: readonly EngineerRod[] }
  /** Walkways: their loads and anchors. */
  | { readonly kind: 'walks'; readonly count: number }
  /**
   * Caps cast on column stubs, the legs that stand on them, and the stubs' sides (`said`: from the
   * floor, else the start): an engineer checks the stubs' bars.
   */
  | {
      readonly kind: 'caps';
      readonly legs: readonly EngineerLeg[];
      readonly stubMm: readonly [number, number];
      readonly said: boolean;
    }
  /**
   * Wet soil on a roof garden under the steel, the deepest of them: its depth (`said`: from the floor,
   * else the start), its kilos on a square metre, and the pack's kilos for each 10 cm of it.
   */
  | {
      readonly kind: 'soil';
      readonly mm: number;
      readonly kgM2: number;
      readonly perKg: number;
      readonly said: boolean;
    }
  /** A waterproof coat round the blocks, made good by others. */
  | { readonly kind: 'coat_others'; readonly roofs: number }
  /** No wind shield at the high edge where the market's rule asks one. */
  | { readonly kind: 'shield'; readonly rows: number };

const CARD_KINDS: ReadonlySet<string> = new Set(STEEL_NOTE_ORDER);

/** Whether a note of the list is one of the card's own (`SteelCardNote`). */
export const engineerNoteIsCard = (note: EngineerNote): note is SteelCardNote =>
  CARD_KINDS.has(note.kind);

/** A note of the list by its own key among the notes: a card note's, else its kind. */
export const engineerNoteKeyOf = (note: EngineerNote): string =>
  engineerNoteIsCard(note) ? steelNoteKeyOf(note) : note.kind;

/**
 * A lightning rod as the list names it, in the design's order: its height, and how far its top stands
 * over the highest panel of its roof, below 0 when lower (`null`: no panel there).
 */
export interface EngineerRod {
  readonly heightM: number;
  readonly overM: number | null;
}

/** A leg as the list names it: its row's number and its own along the row, each from 1. */
export interface EngineerLeg {
  readonly row: number;
  readonly leg: number;
}
