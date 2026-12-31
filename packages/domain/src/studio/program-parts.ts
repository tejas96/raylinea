import type { ProgramColour } from './program-colours';
import type { Solid } from './program-solids';
import type { V3 } from './steel-maker';

/** What a file for another program holds of a design: named parts in groups, each a shape with a place and a colour. */

/** A shape that many parts may share, each at its own place. */
export interface ProgramShape {
  readonly name: string;
  readonly solid: Solid;
}

/** From a shape to its place: its three ways, each as long as the shape grows along it, and its corner. */
export type Placing = readonly [right: V3, deep: V3, up: V3, at: V3];

export interface ProgramPart {
  readonly name: string;
  readonly shape: ProgramShape;
  /** `null`: the shape is in its place already. */
  readonly at: Placing | null;
  readonly colour: ProgramColour;
}

export interface ProgramGroup {
  readonly name: string;
  readonly parts: readonly ProgramPart[];
  readonly groups: readonly ProgramGroup[];
}

/** A part whose shape is no other's. */
export const partOf = (name: string, solid: Solid, colour: ProgramColour): ProgramPart => ({
  ...{ name, colour, at: null },
  shape: { name, solid },
});

/** Every part of some groups, and of the groups in them. */
export const partsIn = (groups: readonly ProgramGroup[]): readonly ProgramPart[] =>
  groups.flatMap(({ parts, groups: under }) => [...parts, ...partsIn(under)]);
