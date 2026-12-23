/** What a person holds while dragging in the roof step. */

/** What a person holds while dragging. */
export type RoofGrip =
  | { readonly kind: 'corner'; readonly roof: number; readonly corner: number }
  /** The + on an edge: a new corner at its middle, dragged out at once. */
  | { readonly kind: 'plus'; readonly roof: number; readonly edge: number }
  | { readonly kind: 'move'; readonly roof: number }
  | { readonly kind: 'turn'; readonly roof: number }
  /** A round side's handle: more round or less (by `roofCurvesOf`'s place). */
  | { readonly kind: 'curve'; readonly roof: number; readonly curve: number }
  /** One end of a line on a roof, slid along the edge or line it sits on. */
  | {
      readonly kind: 'line_end';
      readonly roof: number;
      readonly line: number;
      readonly end: 0 | 1;
    };
