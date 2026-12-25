import type { Color, Point } from '../scene/maths';

export type Box = readonly [left: number, top: number, right: number, bottom: number];

/** Measured in the 3D model of the house. Pixels are pixels of the day pictures. */
export type HouseData = {
  width: number;
  height: number;
  /** File numbers of the day pictures, one for each part of the day. */
  pictures: number[];
  skyColors: Color[];
  /** Where the smaller pictures with panels sit on the day pictures. */
  roofBox: Box;
  /** Every half hour from 6:00 to 18:00. `lit` has one digit for each roof cell. */
  sun: { height: number; facing: number; lit: string }[];
  shade: {
    start: number;
    step: number;
    count: number;
    tree: Box;
    chimney: Box;
    /** Middle of the tree shade and of the chimney shade on the roof. */
    centers: [tree: Point, chimney: Point][];
    /** Part of each panel in the shade. */
    power: number[][];
  };
};
