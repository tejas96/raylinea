/** One line of panels of a table, metres up from the table's low edge: its low edge and its high one. */
export interface PanelReach {
  readonly from: number;
  readonly to: number;
}

/** A purlin's place is saved to the millimetre, a panel's edge is not. */
const EDGE_M = 0.001;

/** Whether a purlin at `at` stands under a line of panels. */
export const inPanelLine = ({ from, to }: PanelReach, at: number): boolean =>
  at >= from - EDGE_M && at <= to + EDGE_M;
