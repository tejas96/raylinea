import type { StudioScreen } from '@raylinea/data/react';
import {
  type SteelScreenOf,
  steelBayTapped,
  steelPartsNear,
  steelPartTapped,
  steelRodTapped,
} from '@raylinea/data/react/studio';
import type { CameraPose, ScreenProjector } from '@raylinea/domain';
import type { RefObject } from 'react';

/**
 * A tap on the Structure step's steel (`T-M05-005`): the handle the scene feeds the size marks each
 * frame and each tap on the map that no mark took, and what such a tap does to the steel.
 */

/** What the scene hands the marks each frame it draws, and a tap on the map. */
export interface SteelMarksHandle {
  /** Where the world falls on the screen now, the screen's size, and the camera as it stands. */
  frame(
    screen: ScreenProjector,
    size: { readonly width: number; readonly height: number },
    pose: CameraPose,
  ): void;
  /** A tap on the map that no mark took: the steel's while its step is in hand. */
  tapAt(clientX: number, clientY: number): boolean;
}

/** The marks' own part of the scene's props: the handle the scene feeds. */
export interface SizesHeld {
  readonly handle: RefObject<SteelMarksHandle | null>;
}

/** A tap on the map: the steel's first, in the Structure step; else the map's own. */
export const steelTapFirst =
  ({ handle }: SizesHeld, mapTap: (x: number, y: number) => void) =>
  (x: number, y: number) => {
    if (handle.current?.tapAt(x, y) !== true) mapTap(x, y);
  };

/**
 * A tap on the steel: a lightning rod opens on its own foot; else the part within a finger is picked —
 * a bar or a long bar's join, the next one under it on a second tap; else, with nothing picked, an empty
 * bay takes a brace; else the picked part is let go.
 */
export function steelTapped(
  steel: StudioScreen['steel'],
  drawn: StudioScreen['steelDrawn'],
  screenOf: SteelScreenOf,
  at: { readonly x: number; readonly y: number },
): void {
  const { made } = drawn;
  const rod = steelRodTapped(drawn.rods, screenOf, at);
  if (rod !== null) {
    steel.hand.moves.openRod(rod);
    return;
  }
  if (made === null) return;
  const part = steelPartTapped(steelPartsNear(made, screenOf, at), steel.sizes?.part?.pick ?? null);
  const loose = part === null && steel.editable && steel.sizes?.part == null;
  const bay = loose ? steelBayTapped(made, screenOf, at) : null;
  if (bay !== null) steel.hand.moves.braceAt(bay);
  else steel.moves.pickPart(part);
}
