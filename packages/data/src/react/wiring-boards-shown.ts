import type { BoxId, FaultTone } from '@raylinea/domain';

/** A board of a big site: how many inverters end at it, and what they carry. */
export interface BoardRow {
  readonly nth: number;
  readonly boxes: number;
  readonly panels: number;
  readonly tone: FaultTone | null;
}

/** An inverter in the list of a board. */
export interface BoxRow {
  readonly box: BoxId;
  readonly nth: number;
  readonly panels: number;
  readonly strings: number;
  /** Its first and its last string, where their numbers follow each other. */
  readonly span: readonly [number, number] | null;
  readonly tone: FaultTone | null;
}

export interface BoardView {
  readonly nth: number;
  readonly boxes: readonly BoxRow[];
  /** The one of them that was touched on the house: the list opens on it. */
  readonly near: BoxId | null;
}
