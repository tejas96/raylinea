import type { Color, Point } from '../scene/maths';

/** x, y and 1 where the camera sees the cable. */
export type CablePoint = readonly [x: number, y: number, seen: number];

/** Measured in the 3D model of the campus. Points are parts of the picture, 0 to 1. */
export type CampusData = {
  width: number;
  height: number;
  skyColor: Color;
  /** In the order in which they are filled. */
  roofs: {
    height: number;
    count: number;
    middle: Point;
    roof: Point[];
    office: Point[];
    /** Four corners for each panel, one number after the other. */
    panels: number[];
  }[];
  /** One entry for each roof, in the same order. */
  cables: CablePoint[][][];
  gridCable: CablePoint[][];
  inverter: Point[];
};
