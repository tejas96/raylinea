import type { FocusFacts, FocusParts } from './focus-parts';
import { roadBesideAlone } from './focus-road';
import { stripAlone } from './focus-strip';

/**
 * Measure in focus mode (owner 2026-12-11, board B): its tool stands in every step and view while
 * nothing else is in hand. While it runs it is the job: the roof's own tools and handles step
 * aside, so a tap lands on the roof's corner and never on its handle, and the design's Undo waits —
 * the slim pill carries Measure's own. On a phone the pill holds the foot alone (the owner's rule
 * for the foot): every other foot tool steps aside until × closes it.
 */

/**
 * Measure's tool: shown while nothing else is in hand, and while Measure runs on a wide screen. On a phone
 * the time strip and the street photo each have the foot alone; LiDAR's tools stand at the top.
 */
export function measureToolOf(facts: FocusFacts): FocusParts['measure'] {
  if (facts.measuring === true) return facts.phone ? 'hidden' : 'shown';
  if (facts.job !== 'looking' || facts.road === 'big') return 'hidden';
  const atTop = facts.lidar && facts.view !== 'top';
  return !atTop && (stripAlone(facts) || roadBesideAlone(facts)) ? 'hidden' : 'shown';
}

const MEASURING: Partial<FocusParts> = {
  pencil: 'hidden',
  roofs: 'hidden',
  magnet: 'hidden',
  wipe: 'hidden',
  undo: 'hidden',
  redo: 'hidden',
  roofHandles: 'hidden',
  lengthLabels: 'hidden',
  // The pill stands in its own slot at the foot, in LiDAR too.
  bottomBar: 'hidden',
  road: 'hidden',
  roadSun: 'hidden',
  roadDesign: 'hidden',
};

const MEASURING_ON_PHONE: Partial<FocusParts> = {
  ...MEASURING,
  layers: 'hidden',
  zoom: 'hidden',
  sun: 'hidden',
  lidar: 'hidden',
};

/** The parts while Measure runs; the same parts while it does not. */
export function measuringParts(parts: FocusParts, facts: FocusFacts): FocusParts {
  if (facts.measuring !== true) return parts;
  return { ...parts, ...(facts.phone ? MEASURING_ON_PHONE : MEASURING) };
}
