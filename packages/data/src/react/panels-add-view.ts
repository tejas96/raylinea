import type { AddPanels, PanelRow, SightAt } from '@raylinea/domain';

/** Panels added by hand, as the card shows them. */

export interface AddView extends Pick<AddPanels, 'what' | 'way' | 'across' | 'up' | 'missed'> {
  /** An area is drawn, and waits for its yes. */
  readonly areaWaits: boolean;
  /**
   * How many the drawn area holds; `null` with none drawn. `looking`: it is worked out; `shade`: none, for
   * every place in it is too shady.
   */
  readonly fits: number | null | 'looking' | 'failed' | 'shade';
}

export interface AddMoves {
  readonly openAdd: () => void;
  readonly chooseAdd: (what: AddPanels['what']) => void;
  readonly addWay: (way: PanelRow['way']) => void;
  /** The block's size, as a finger slides over the squares. */
  readonly sizeBlock: (across: number, up: number) => void;
  /** An area is drawn by one drag; `false` where none begins here. */
  readonly areaDown: (sight: SightAt) => boolean;
  readonly areaTo: (sight: SightAt) => void;
  readonly areaUp: (keeps: boolean) => void;
  /** Undo takes the area that waits off the roof first; `false` with none. */
  readonly dropArea: () => boolean;
  /** The yes to the panels in glass in the drawn area: one Undo step. */
  readonly placeArea: () => void;
}
