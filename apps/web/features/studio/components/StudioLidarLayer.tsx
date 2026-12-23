'use client';
import type { LidarCut } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Line } from '@react-three/drei';
import { memo } from 'react';
import type { ClearGround } from './camera-limits';
import { CompareGhost, type CompareRoof, CompareSplit, drawnSide } from './StudioLidarCompare';
import { LidarPinFollower } from './StudioLidarPins';
import { type LidarScanShown, StudioLidarScan } from './StudioLidarScan';
import { StudioSunlight } from './StudioSunlight';
import type { SceneScreen } from './scene-screen';

/**
 * LiDAR in the scene: on, the stage goes dark and the flat picture steps aside for
 * the scan (`null` until built); the roofs' sunlight while Sunlight shows; the pins on the roofs.
 * Off, nothing of it shows: the scan is LiDAR's alone.
 */
export interface LidarLayerShown {
  readonly on: boolean;
  readonly scan: LidarScanShown | null;
  readonly sunlight: Parameters<typeof StudioSunlight>[0] | null;
  /** The pins on the drawn roofs, which the page draws and each frame places. */
  readonly pins: Omit<Parameters<typeof LidarPinFollower>[0], 'screen'>;
  /** The picked roofs' outlines at their tops: their roof lines stand thick. */
  readonly picked: readonly { readonly corners: readonly GroundPoint[]; readonly topM: number }[];
  /**
   * The ground the scan covers, where it lies now: the camera's room while LiDAR is on, as the sky
   * picture is its room otherwise; `null` until the scan is built.
   */
  readonly ground: ClearGround | null;
  /** Compare's scan side while its line is in view or the scan stands alone; `null` at 100 (drawn). */
  readonly compare: { readonly share: number; readonly roofs: readonly CompareRoof[] } | null;
  /** Where the scan casts no shadow: each found thing a person turned to cast none. */
  readonly shadeCuts: readonly LidarCut[];
}

/** A picked roof's line stands this far over its top, and this wide in CSS pixels. */
const PICKED_LIFT_M = 0.08;
const PICKED_LINE_PX = 4;

export const StudioLidarLayer = memo(function StudioLidarLayer({
  on,
  scan,
  sunlight,
  pins,
  picked,
  compare,
  shadeCuts,
  screen,
  palette,
  seeThrough,
}: LidarLayerShown & {
  readonly screen: SceneScreen;
  readonly palette: ThemePalette;
  readonly seeThrough: boolean;
}) {
  // The scan is drawn wherever the layer holds one; the stage, the sunlight and the pins are LiDAR's.
  const scanShown =
    scan === null ? null : (
      <StudioLidarScan
        shown={scan}
        palette={palette}
        seeThrough={seeThrough}
        shadeCuts={shadeCuts}
      />
    );
  if (!on) return scanShown;
  return (
    <>
      {scanShown}
      {sunlight === null ? null : <StudioSunlight {...sunlight} />}
      <LidarPinFollower {...pins} screen={screen} />
      {compare === null ? null : (
        <>
          <CompareGhost roofs={compare.roofs} palette={palette} />
          <CompareSplit share={compare.share} />
        </>
      )}
      {picked.map(({ corners, topM }) => (
        <Line
          key={corners.map((c) => `${c.east},${c.north}`).join(';')}
          points={[...corners, corners[0] ?? { east: 0, north: 0 }].map(
            (c) => [c.east, topM + PICKED_LIFT_M, -c.north] as [number, number, number],
          )}
          color={palette['scene-line']}
          lineWidth={PICKED_LINE_PX}
          userData={drawnSide}
        />
      ))}
    </>
  );
});
