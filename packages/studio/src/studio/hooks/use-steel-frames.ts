'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { Reveal } from '../components/camera-reveal';
import { useSteelBuildFrame } from './use-steel-build-frame';
import { useSteelEngineerFrame } from './use-steel-engineer-frame';
import { useSteelFeetFrame } from './use-steel-feet-frame';
import { useSteelLineFrame } from './use-steel-line-frame';
import {
  steelListShown,
  steelRainShown,
  useSteelListFrame,
  useSteelRainFrame,
} from './use-steel-notes-frame';
import { steelRodOpen, useSteelRodFrame } from './use-steel-rod-frame';
import { useSteelRowFrame } from './use-steel-row-frame';
import { type SteelSplitFrame, useSteelSplitFrame } from './use-steel-split-frame';
import { type SteelTapFrame, useSteelTapFrame } from './use-steel-tap-frame';
import { useWalkLineFrame } from './use-walk-line-frame';

/**
 * The Structure step's own boxes for the camera: the roofs being tapped, a slab joint a
 * split asks about, the walkways a rail line names and the thing legs with no free place stand on once
 * their note names another place, a lightning rod picked, the roofs of the line open on the card, a row opened from All steel, the table How
 * it is built lights, the roofs'
 * tops a list is read under (the notes, All facts, the engineer's list) and Rain lies on, and the place
 * a line of the engineer's list names — each framed as its own ask comes.
 */
export function useSteelFrames(studio: StudioScreen): {
  /** The taps' frame, which also holds the view firm while the roof is tapped. */
  readonly tap: SteelTapFrame | null;
  /** The boxes the person asked to see, and those that only need room on the screen (`CameraAsk`). */
  readonly goes: readonly (SteelSplitFrame | null)[];
  readonly rooms: readonly (SteelSplitFrame | null)[];
  /** The roofs' tops over a list, brought into the room by the smallest move where they fit. */
  readonly reveals: readonly (Reveal | null)[];
} {
  const tap = useSteelTapFrame(studio);
  const split = useSteelSplitFrame(studio);
  const walkLine = useWalkLineFrame(studio);
  const feet = useSteelFeetFrame(studio);
  const rod = useSteelRodFrame(studio);
  const row = useSteelRowFrame(studio);
  const line = useSteelLineFrame(studio);
  const build = useSteelBuildFrame(studio);
  const list = useSteelListFrame(studio);
  const rain = useSteelRainFrame(studio);
  const engineer = useSteelEngineerFrame(studio);
  return {
    tap,
    goes: [tap, split, row, line, build?.again === true ? null : build, rain.frame, engineer],
    rooms: [walkLine, feet, rod, build?.again === true ? build : null, list.frame],
    // Rain's floors are framed close, as the arrows and a tap for a drain need: never only revealed.
    reveals: [list.reveal],
  };
}

/**
 * The Structure step keeps one thing in view itself: the roofs being tapped, a slab joint a split asks
 * about, the table How it is built lights, a lightning rod picked, the roofs a list is read under and
 * Rain lies on — never a frame that flies out to fit the whole house over them. A note at rest keeps
 * nothing: the opening view frames the whole building over it, and so does a part opened at the foot.
 */
export const steelKeepsOne = (studio: StudioScreen): boolean =>
  studio.step === 'structure' &&
  (steelListShown(studio) ||
    studio.steel.foot?.kind === 'tap' ||
    studio.steel.foot?.kind === 'build' ||
    studio.steel.hand.split !== null ||
    steelRodOpen(studio) !== null ||
    steelRainShown(studio));
