import { clamp, mix, smooth } from '../scene/maths';

// Seconds of the story: scan, panels, power, then the line comes to the middle.
export const firstPanels = 3.1;
export const roofStep = 0.8;
export const fallTime = 1.5;
export const panelsDone = firstPanels + 3 * roofStep + fallTime;
export const storyEnd = 11.4;
const lineReturns = panelsDone + 2.4;

export const views = ['lidar', 'both', 'built'] as const;
export type View = (typeof views)[number];
export const viewLine: Record<View, number> = { lidar: 1, both: 0.5, built: 0 };

export const isScanning = (time: number) => time < firstPanels - 0.3;

/** How far the panels of a roof are down, 0 to 1. */
export function landed(roof: number, time: number) {
  return 1 - (1 - clamp((time - firstPanels - roof * roofStep) / fallTime)) ** 3;
}

/** Where the scan line is, as a part of the width, while the story plays. */
export function lineAt(time: number) {
  if (time < firstPanels) return smooth(0.4, firstPanels - 0.3, time);
  return time < lineReturns ? 1 : mix(1, 0.5, smooth(lineReturns, storyEnd, time));
}

/** The line itself rests while the panels come down, because it is at the edge. */
export function showsLine(time: number, free: boolean) {
  return free || time < firstPanels - 0.25 || time > lineReturns - 0.1;
}

/** When a cable starts to draw itself and when it is complete. */
export function cableTimes(roof: number) {
  const start = firstPanels + roof * roofStep + fallTime;
  return { start, end: start + 1.9 };
}
export const gridTimes = { start: panelsDone + 1.75, end: panelsDone + 2.6 };
export const inverterOn = (time: number) => smooth(panelsDone + 1.4, panelsDone + 1.9, time);
