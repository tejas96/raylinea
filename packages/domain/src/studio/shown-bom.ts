import type { BomGroupName, BomLeft, BomLine, BomName, BomSpec } from './bom';
import type { BomChange, BomOption, BomOwn, BomWords } from './hand-bom';
import type { Stored } from './roof-parts';

/**
 * A BOM as a person reads it: the count of the design with their changes on top (`bom-with.ts`). It is worked
 * out each time, so the design's own number always stands beside theirs.
 */

/** Why a line is not as the design has it. Counts are in the line's own unit, whatever it is ordered in. */
export type BomLabel =
  /** A free choice of a person. */
  | { readonly kind: 'added' }
  | { readonly kind: 'extra'; readonly by: number; readonly unit: string }
  /** The BOM and the drawings no longer say the same. */
  | { readonly kind: 'fewer'; readonly by: number; readonly unit: string }
  | { readonly kind: 'size'; readonly drawn: string }
  | { readonly kind: 'metal' }
  | { readonly kind: 'model'; readonly drawn: string; readonly step: 'panels' | 'wiring' }
  /** The design moved under a typed order. */
  | { readonly kind: 'moved'; readonly was: number; readonly is: number; readonly unit: string }
  /** The design has no such line any more: the person says what happens to it. */
  | { readonly kind: 'gone' }
  /** An item kept by hand as the design dropped its line: the design has that line again, so it is in the list twice. */
  | { readonly kind: 'again' }
  /** Its tick is off. */
  | { readonly kind: 'off' };

interface AnyLine {
  /** Names the line to every act on it (`bom-acts.ts`). */
  readonly key: string;
  readonly group: BomGroupName;
  /** In the size that is bought; `null`: an own item, which has only its typed name. */
  readonly name: BomName | { readonly of: 'option'; readonly option: Stored<BomOption> } | null;
  /** As it is bought, its kilos those of the order. */
  readonly spec: BomSpec | null;
  readonly words: BomWords;
  readonly make: string | null;
  /** The two together, before any extra. */
  readonly base: number;
  /** More than that, or fewer (under 0), as a person asked for it, in the line's own unit. */
  readonly by: number;
  readonly order: number;
  /** What the order is counted in: a unit of ours by its key, or a typed word. */
  readonly unit: string;
  /** What the design counts it in, or a person's own item. */
  readonly ownUnit: string;
  /** How much of `ownUnit` one of `unit` holds; `null`: it is ordered in its own unit. */
  readonly holds: number | null;
  readonly labels: readonly BomLabel[];
  /** The one line of its part. */
  readonly alone: boolean;
  /** Something a person changed that a buyer must see: a typed make or note alone is not. */
  readonly byHand: boolean;
  /** It is in the order, and in the count of items: its tick is on, and the design still has it. */
  readonly counts: boolean;
}

/** One the design counts. */
export interface DesignLine extends AnyLine {
  readonly from: 'design';
  /** The design's own line, in the group the count gives it. */
  readonly line: BomLine & { readonly group: BomGroupName };
  /** What the design needs, and what is bought more. */
  readonly qty: number;
  readonly wastage: number;
  readonly change: BomChange | null;
  readonly own: null;
}

/** What no design counts. */
interface Uncounted extends AnyLine {
  readonly line: null;
  readonly qty: null;
  readonly wastage: null;
}

/** An item of a person's own. */
interface OwnLine extends Uncounted {
  readonly from: 'own';
  readonly change: null;
  readonly own: BomOwn;
}

/** A change whose line the design no longer has. */
interface GoneLine extends Uncounted {
  readonly from: 'gone';
  readonly change: BomChange;
  readonly own: null;
}

export type ShownLine = DesignLine | OwnLine | GoneLine;

export interface ShownGroup {
  readonly group: BomGroupName;
  readonly lines: readonly ShownLine[];
  /** The optional items that are neither added yet nor counted by the design. */
  readonly offers: readonly BomOption[];
}

export interface ShownBom {
  /** All ten: an item may be added to one the design has nothing for. */
  readonly groups: readonly ShownGroup[];
  /** The lines that are in the order: one left out stands in the list and is not in this number. */
  readonly items: number;
  readonly byHand: number;
  readonly left: readonly BomLeft[];
}
